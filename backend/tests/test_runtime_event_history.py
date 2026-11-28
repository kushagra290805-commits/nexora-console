"""F10 read-only route contract, synthetic records/identities; no live Odoo/JWT."""
import sys
from pathlib import Path
from unittest.mock import MagicMock
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
sys.path.insert(0, str(Path(__file__).parents[1]))
from api import routes
from security.auth import get_current_user

@pytest.fixture
def boundary(monkeypatch):
    owner = MagicMock()
    rows = [{'id': i, 'builder_session_id': 90001, 'runtime_type': 'synthetic',
             'event_type': 'test', 'message': 'Synthetic event', 'timestamp': '2026-10-24 00:00:00'}
            for i in range(1, 2606)]
    rows.append({**rows[0], 'id': 90000, 'builder_session_id': 90002})
    def read(model, domain, fields, limit, order):
        assert model == 'nexora.runtime_event'
        assert fields == ['id', 'runtime_type', 'event_type', 'message', 'timestamp']
        selected = rows
        for field, op, value in domain:
            selected = [r for r in selected if (r[field] == value if op == '=' else r[field] > value if op == '>' else r[field] < value)]
        return sorted(selected, key=lambda r: r['id'], reverse=order == 'id desc')[:limit]
    owner.search_read.side_effect = read
    monkeypatch.setattr(routes, 'get_odoo_client', lambda: owner)
    access = MagicMock(return_value=True)
    monkeypatch.setattr(routes.session_adapter, 'verify_session_access', access)
    app = FastAPI(); app.include_router(routes.router)
    app.dependency_overrides[get_current_user] = lambda: {'uid': 90001, 'role': 'developer'}
    return app, TestClient(app), owner, access


def test_default_ascending_legacy_schema_and_exclusive_since(boundary):
    _, client, owner, access = boundary
    result = client.get('/sessions/90001/events?since_id=3').json()
    assert [e['id'] for e in result['events']] == list(range(4, 104))
    assert set(result['events'][0]) == {'id', 'runtime_type', 'event_type', 'message', 'metadata', 'timestamp'}
    assert result['pagination'] == {'order': 'asc', 'has_more': True, 'next_since_id': 103, 'next_before_id': None}
    access.assert_called_once_with(90001, 90001, 'developer')
    assert owner.search_read.call_args.kwargs == {'limit': 101, 'order': 'id asc'}

@pytest.mark.parametrize('limit,count', [(0, 1), (-1, 1), (500, 500), (501, 500)])
def test_existing_limit_clamping(boundary, limit, count):
    _, client, owner, _ = boundary
    result = client.get(f'/sessions/90001/events?limit={limit}').json()
    assert len(result['events']) == count
    assert owner.search_read.call_args.kwargs['limit'] == count + 1


def test_descending_exclusive_cursors_reach_tail_without_other_sessions(boundary):
    _, client, _, _ = boundary
    collected = []; before = None
    for _ in range(4):
        params = {'limit': 500, 'order': 'desc'}
        if before is not None: params['before_id'] = before
        result = client.get('/sessions/90001/events', params=params).json()
        collected += [e['id'] for e in result['events']]
        before = result['pagination']['next_before_id']
        assert result['pagination']['next_since_id'] is None
    assert collected == list(range(2605, 605, -1))
    assert len(set(collected)) == 2000 and result['pagination']['has_more'] is True

@pytest.mark.parametrize('since,count,more', [(2105, 500, False), (2104, 500, True), (2605, 0, False)])
def test_exact_final_and_empty_metadata(boundary, since, count, more):
    _, client, _, _ = boundary
    result = client.get(f'/sessions/90001/events?order=desc&limit=500&since_id={since}').json()
    assert len(result['events']) == count and result['pagination']['has_more'] is more
    if not more: assert result['pagination']['next_before_id'] is None

@pytest.mark.parametrize('query', ['order=sideways', 'before_id=0', 'before_id=-1', 'before_id=abc'])
def test_invalid_new_cursor_parameters_do_not_read_owner(boundary, query):
    _, client, owner, _ = boundary
    assert client.get('/sessions/90001/events?' + query).status_code == 422
    owner.search_read.assert_not_called()

@pytest.mark.parametrize('role,allowed,expected', [(None, True, 401), ('client', True, 403), ('developer', False, 403)])
def test_unchanged_read_access_guards(boundary, role, allowed, expected):
    app, client, owner, access = boundary
    app.dependency_overrides.clear()
    if role: app.dependency_overrides[get_current_user] = lambda: {'uid': 90001, 'role': role}
    access.return_value = allowed
    assert client.get('/sessions/90001/events?order=desc').status_code == expected
    owner.search_read.assert_not_called()


def test_owner_failure_remains_error_not_empty_success(boundary):
    _, client, owner, _ = boundary
    owner.search_read.side_effect = RuntimeError('synthetic read failure')
    result = client.get('/sessions/90001/events?order=desc')
    assert result.status_code == 500 and 'events' not in result.json()
