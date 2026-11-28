"""Comprehensive tests for Odoo JSON-RPC composition responses, route error preservation,
and project identity resolution in the FastAPI BFF."""
import os
import sys
from unittest.mock import MagicMock, patch

os.environ.setdefault("DEBUG", "true")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from adapters.session_adapter import SessionAdapter
from main import app
from security.auth import get_current_user

unwrap = SessionAdapter.unwrap_composition_rpc


def _wrap(result):
    return {"jsonrpc": "2.0", "id": 1, "result": result}


# ============================================================================
# 1. unwrap_composition_rpc Unit Tests
# ============================================================================

def test_success_dict_is_unwrapped():
    payload = _wrap({"status": "success", "composition_uuid": "comp-123"})
    result = unwrap(payload)
    assert result == {"status": "success", "composition_uuid": "comp-123"}


def test_success_non_dict_defaults_to_success_status():
    assert unwrap(_wrap(True)) == {"status": "success"}
    assert unwrap(_wrap("ok")) == {"status": "success"}


@pytest.mark.parametrize("msg,status", [
    ("Forbidden", 403),
    ("Session not found", 404),
    ("Undo unavailable", 409),
    ("Redo unavailable", 409),
])
def test_known_business_rejections_map_to_status(msg, status):
    with pytest.raises(HTTPException) as exc:
        unwrap(_wrap({"error": msg}))
    assert exc.value.status_code == status
    assert exc.value.detail == msg


def test_validation_message_is_422_with_detail():
    with pytest.raises(HTTPException) as exc:
        unwrap(_wrap({"error": "Invalid max_width token"}))
    assert exc.value.status_code == 422
    assert exc.value.detail == "Invalid max_width token"


@pytest.mark.parametrize("msg", [
    "Traceback (most recent call last):\n  File 'builder.py', line 42",
    "line1\nline2",
    "x" * 301,
])
def test_non_presentable_message_is_sanitized_to_generic(msg):
    with pytest.raises(HTTPException) as exc:
        unwrap(_wrap({"error": msg}))
    assert exc.value.status_code == 422
    assert "Traceback" not in exc.value.detail
    assert "\n" not in exc.value.detail
    assert exc.value.detail == "The change was rejected by the builder"


def test_jsonrpc_level_error_is_502_and_hides_debug():
    payload = {
        "jsonrpc": "2.0",
        "id": 1,
        "error": {
            "code": 200,
            "message": "Odoo Server Error",
            "data": {
                "name": "odoo.exceptions.ValidationError",
                "debug": "Traceback secret_internal_db_query_leak"
            }
        }
    }
    with pytest.raises(HTTPException) as exc:
        unwrap(payload)
    assert exc.value.status_code == 502
    assert "secret" not in exc.value.detail
    assert exc.value.detail == "The composition service could not process this request"


@pytest.mark.parametrize("malformed", [
    "garbage_string",
    12345,
    ["not", "a", "dict"],
    None,
])
def test_malformed_non_dict_envelopes_return_502(malformed):
    with pytest.raises(HTTPException) as exc:
        unwrap(malformed)
    assert exc.value.status_code == 502
    assert exc.value.detail == "Unexpected response from composition service"


# ============================================================================
# 2. Route-Level Composition Tests (Preservation of HTTP Exceptions)
# ============================================================================

@pytest.fixture
def auth_client():
    """TestClient with authenticated user dependency override."""
    app.dependency_overrides[get_current_user] = lambda: {
        "uid": 1,
        "sub": "developer_test",
        "role": "developer"
    }
    client = TestClient(app)
    yield client
    app.dependency_overrides.clear()


@pytest.mark.parametrize("status_code,detail", [
    (403, "Forbidden"),
    (404, "Session not found"),
    (409, "Undo unavailable"),
    (422, "Invalid token value"),
    (502, "The composition service is unavailable"),
])
def test_mutate_route_preserves_http_exceptions(auth_client, status_code, detail):
    with patch("api.routes._require_session_access", return_value=True), \
         patch("api.routes.session_adapter.mutate_composition", side_effect=HTTPException(status_code=status_code, detail=detail)):
        res = auth_client.post(
            "/api/v1/sessions/10/composition/mutate",
            json={"instance_id": "inst_1", "property": "padding", "value": "spacing-md"}
        )
        assert res.status_code == status_code
        assert res.json().get("detail") == detail


def test_mutate_route_missing_fields_validation(auth_client):
    with patch("api.routes._require_session_access", return_value=True):
        res = auth_client.post(
            "/api/v1/sessions/10/composition/mutate",
            json={"instance_id": "inst_1"}  # missing 'property'
        )
        assert res.status_code == 422
        assert "instance_id and property are required" in res.json().get("detail")


def test_undo_route_preserves_conflict_409(auth_client):
    with patch("api.routes._require_session_access", return_value=True), \
         patch("api.routes.session_adapter.undo_composition", side_effect=HTTPException(status_code=409, detail="Undo unavailable")):
        res = auth_client.post("/api/v1/sessions/10/composition/undo")
        assert res.status_code == 409
        assert res.json().get("detail") == "Undo unavailable"


def test_redo_route_preserves_conflict_409(auth_client):
    with patch("api.routes._require_session_access", return_value=True), \
         patch("api.routes.session_adapter.redo_composition", side_effect=HTTPException(status_code=409, detail="Redo unavailable")):
        res = auth_client.post("/api/v1/sessions/10/composition/redo")
        assert res.status_code == 409
        assert res.json().get("detail") == "Redo unavailable"


# ============================================================================
# 3. Project Identity & Authorization in Session Creation
# ============================================================================

def test_create_session_numeric_project_id_accessible(auth_client):
    mock_project = {"id": "12", "name": "Acme Web Portal"}
    mock_session = {"id": "42", "name": "Sprint 1", "projectId": "Acme Web Portal"}

    with patch("api.routes.project_adapter.get_project", return_value=mock_project), \
         patch("api.routes.session_adapter.create_session", return_value=mock_session) as mock_create:
        res = auth_client.post(
            "/api/v1/sessions",
            json={"name": "Sprint 1", "projectId": "12", "builderConfigurationId": 1}
        )
        assert res.status_code == 200
        # Check that data['projectId'] was resolved to the canonical project name
        called_data = mock_create.call_args[0][0]
        assert called_data["projectId"] == "Acme Web Portal"


def test_create_session_numeric_project_id_inaccessible_returns_404(auth_client):
    with patch("api.routes.project_adapter.get_project", return_value=None):
        res = auth_client.post(
            "/api/v1/sessions",
            json={"name": "Sprint 1", "projectId": "999", "builderConfigurationId": 1}
        )
        assert res.status_code == 404
        assert "Project not found or you do not have access to it" in res.json().get("detail")


def test_create_session_named_project_inaccessible_returns_403(auth_client):
    mock_client = MagicMock()
    mock_client.search_read.return_value = [{"id": 99, "name": "Confidential Internal"}]

    with patch("api.routes.get_odoo_client", return_value=mock_client), \
         patch("api.routes.project_adapter.verify_project_access", return_value=False):
        res = auth_client.post(
            "/api/v1/sessions",
            json={"name": "Sprint 1", "projectId": "Confidential Internal", "builderConfigurationId": 1}
        )
        assert res.status_code == 403
        assert "Project not found or you do not have access to it" in res.json().get("detail")


def test_create_session_ad_hoc_project_label_allowed(auth_client):
    mock_client = MagicMock()
    mock_client.search_read.return_value = []  # No registered project by this name
    mock_session = {"id": "43", "name": "Ad-hoc Session", "projectId": "Feature/Checkout"}

    with patch("api.routes.get_odoo_client", return_value=mock_client), \
         patch("api.routes.session_adapter.create_session", return_value=mock_session):
        res = auth_client.post(
            "/api/v1/sessions",
            json={"name": "Ad-hoc Session", "projectId": "Feature/Checkout", "builderConfigurationId": 1}
        )
        assert res.status_code == 200
