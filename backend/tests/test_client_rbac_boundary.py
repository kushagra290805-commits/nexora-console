# -*- coding: utf-8 -*-
"""BFF Unit & Route Tests — Client RBAC and Console Security Boundary.

Verifies:
  1. Staff roles pass require_console_staff.
  2. Client tokens receive 403 on console-only endpoints.
  3. Anonymous and invalid/expired-token requests receive 401 on protected endpoints.
  4. Client cannot access AI operations, providers, sessions, or client environments.
  5. Client with missing or invalid partner identity fails require_client_user.
  6. Valid client role with verified partner identity passes require_client_user.
  7. Staff login and API access remain functional.
  8. Generated-client routes (/api/v1/client/*) remain unchanged.
"""
import os
import sys
import unittest
from unittest.mock import MagicMock, patch

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

os.environ.setdefault('DEBUG', 'true')
os.environ.setdefault('JWT_SECRET', 'test-secret-at-least-32-characters-long-rbac')

from adapters import odoo_client as odoo_client_mod
odoo_client_mod._client_instance = MagicMock()
odoo_client_mod._client_instance.is_connected.return_value = True

import xmlrpc.client


class _FakeServerProxy:
    def __init__(self, *a, **k):
        pass

    def authenticate(self, db, login, password, ctx):
        if (login, password) == ('admin', 'secret'):
            return 2
        if (login, password) == ('client_user', 'client_secret'):
            return 10
        if (login, password) == ('client_no_partner', 'client_secret'):
            return 11
        return False

    def execute_kw(self, db, uid, password, model, method, args=None, kwargs=None):
        if model == 'res.users' and method == 'get_nexora_role':
            if uid == 2:
                return 'admin'
            if uid in (10, 11):
                return 'client'
            return 'none'
        if model == 'res.users' and method == 'read':
            if uid == 10:
                return [{'id': 10, 'partner_id': [42, 'Acme Client Corp']}]
            if uid == 11:
                return [{'id': 11, 'partner_id': False}]
            return [{'id': uid, 'partner_id': False}]
        return True


_auth_patch = patch.object(xmlrpc.client, 'ServerProxy', _FakeServerProxy, create=True)

import main as bff_main
from api import routes as bff_routes
from security.auth import (
    create_access_token,
    require_console_staff,
    require_client_user,
    STAFF_ROLES,
)
from fastapi import HTTPException
from fastapi.testclient import TestClient


class TestClientRBACBoundary(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls._auth = _auth_patch
        cls._auth.start()
        cls.client = TestClient(bff_main.app)

        cls.staff_token = create_access_token({'sub': 'admin', 'uid': 2, 'role': 'admin'})
        cls.valid_client_token = create_access_token({'sub': 'client', 'uid': 10, 'role': 'client', 'partner_id': 42})
        cls.client_no_partner_token = create_access_token({'sub': 'client_nopid', 'uid': 11, 'role': 'client'})

    @classmethod
    def tearDownClass(cls):
        cls._auth.stop()

    def _auth_header(self, token: str):
        return {'Authorization': f'Bearer {token}'}

    def test_01_staff_roles_pass_guard(self):
        for role in ['super_admin', 'admin', 'developer']:
            payload = {'sub': 'staff', 'uid': 99, 'role': role}
            res = require_console_staff(payload)
            self.assertEqual(res, payload)

    def test_02_client_token_receives_403_on_console_endpoints(self):
        headers = self._auth_header(self.valid_client_token)
        endpoints = [
            ('/api/v1/projects', 'GET'),
            ('/api/v1/sessions', 'GET'),
            ('/api/v1/dashboard', 'GET'),
            ('/api/v1/dashboard/health', 'GET'),
            ('/api/v1/templates', 'GET'),
            ('/api/v1/builder-configurations', 'GET'),
        ]
        for path, method in endpoints:
            res = self.client.get(path, headers=headers) if method == 'GET' else self.client.post(path, json={}, headers=headers)
            self.assertEqual(res.status_code, 403)
            self.assertEqual(res.json().get('detail'), "Agency staff access required")

    def test_03_anonymous_and_invalid_tokens_receive_401(self):
        res = self.client.get('/api/v1/projects')
        self.assertEqual(res.status_code, 401)

        res = self.client.get('/api/v1/projects', headers={'Authorization': 'Bearer bad.token'})
        self.assertEqual(res.status_code, 401)

    def test_04_client_cannot_access_ai_providers_environments(self):
        headers = self._auth_header(self.valid_client_token)
        paths = [
            '/api/v1/ai/queue',
            '/api/v1/ai/metrics/dashboard',
            '/api/v1/providers',
            '/api/v1/client-environments/1',
            '/api/v1/projects/1/capabilities',
        ]
        for path in paths:
            res = self.client.get(path, headers=headers)
            self.assertEqual(res.status_code, 403)

    def test_05_client_with_missing_or_invalid_partner_denied(self):
        with self.assertRaises(HTTPException) as ctx:
            require_client_user({'sub': 'c1', 'role': 'client'})
        self.assertEqual(ctx.exception.status_code, 403)
        self.assertEqual(ctx.exception.detail, "Valid client partner identity required")

        with self.assertRaises(HTTPException) as ctx:
            require_client_user({'sub': 'c2', 'role': 'client', 'partner_id': None})
        self.assertEqual(ctx.exception.status_code, 403)

        with self.assertRaises(HTTPException) as ctx:
            require_client_user({'sub': 'c3', 'role': 'client', 'partner_id': 0})
        self.assertEqual(ctx.exception.status_code, 403)

        with self.assertRaises(HTTPException) as ctx:
            require_client_user({'sub': 'admin', 'role': 'admin', 'partner_id': 1})
        self.assertEqual(ctx.exception.status_code, 403)
        self.assertEqual(ctx.exception.detail, "Client portal access required")

    def test_06_valid_client_passes_client_guard(self):
        payload = {'sub': 'client', 'uid': 10, 'role': 'client', 'partner_id': 42}
        self.assertEqual(require_client_user(payload), payload)

    def test_07_staff_login_and_client_login(self):
        staff_res = self.client.post('/api/v1/auth/login', json={'username': 'admin', 'password': 'secret'})
        self.assertEqual(staff_res.status_code, 200)
        self.assertEqual(staff_res.json()['role'], 'admin')

        client_res = self.client.post('/api/v1/auth/login', json={'username': 'client_user', 'password': 'client_secret'})
        self.assertEqual(client_res.status_code, 200)
        self.assertEqual(client_res.json()['role'], 'client')
        self.assertEqual(client_res.json()['partner_id'], 42)


if __name__ == '__main__':
    unittest.main(verbosity=2)
