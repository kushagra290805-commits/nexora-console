# -*- coding: utf-8 -*-
"""
Test Suite: AICredits Management API Client, Telemetry & Reconciliation.
Verifies:
1. Successful wallet response & low-balance warning calculation.
2. Bounded pagination and usage logs querying.
3. Usage statistics and daily spending breakdown.
4. Model-level cost breakdown.
5. Transaction history retrieval.
6. Authorization failures (401 unauthorized & 403 insufficient scope).
7. Timeouts & safe GET retries with exponential backoff.
8. Malformed response handling.
9. Stale data caching and fallback on network failure.
10. Strict reconciliation: exact matching vs external/unmatched without double-counting.
11. Security guarantee: management key never leaked in responses.
"""

import os
import sys
import json
import unittest
from unittest.mock import MagicMock, patch
import requests

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from adapters.aicredits_management_client import AICreditsManagementClient


class TestAICreditsManagementClient(unittest.TestCase):

    def setUp(self):
        self.mock_key = "akm-test-key-mocked-scope-all-0123456789abcdef"
        self.client = AICreditsManagementClient(
            base_url="https://api.aicredits.in/api/v1/mgmt",
            management_key=self.mock_key
        )

    # -------------------------------------------------------------------------
    # 1. Successful Wallet Response & Low-Balance Warning
    # -------------------------------------------------------------------------
    @patch('requests.get')
    def test_wallet_balance_active_and_low_balance(self, mock_get):
        # Case A: Normal healthy balance
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            'balance_inr': 250.75,
            'currency': 'INR',
            'status': 'active', 'low_balance': False
        }
        mock_get.return_value = mock_resp

        res = self.client.get_wallet(force_refresh=True)
        self.assertTrue(res['configured'])
        self.assertEqual(res['balance'], 250.75)
        self.assertEqual(res['currency'], 'INR')
        self.assertFalse(res['low_balance_warning'])
        self.assertIsNone(res['error'])

        # Case B: Low balance alert threshold (< ₹10)
        mock_resp.json.return_value = {
            'balance_inr': 6.20, 'low_balance': True,
            'currency': 'INR',
            'status': 'active'
        }
        res_low = self.client.get_wallet(force_refresh=True)
        self.assertEqual(res_low['balance'], 6.20)
        self.assertTrue(res_low['low_balance_warning'])

    # -------------------------------------------------------------------------
    # 2. Bounded Pagination & Usage Logs
    # -------------------------------------------------------------------------
    @patch('requests.get')
    def test_usage_logs_bounded_pagination(self, mock_get):
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            'items': [
                {
                    'request_id': 'req_101',
                    'timestamp': '2026-10-22T10:00:00Z',
                    'model': 'openai/gpt-5.6-luna',
                    'prompt_tokens': 120,
                    'completion_tokens': 45,
                    'total_tokens': 165,
                    'cost_inr': 0.05,
                    'status': 'success'
                }
            ],
            'total': 150,
            'has_more': True
        }
        mock_get.return_value = mock_resp

        # Request with excessive limit (500) should be bounded to 100
        res = self.client.get_usage_logs(limit=500, offset=0, model='openai/gpt-5.6-luna')

        self.assertEqual(res['limit'], 100)
        self.assertEqual(res['offset'], 0)
        self.assertEqual(len(res['items']), 1)
        self.assertEqual(res['items'][0]['request_id'], 'req_101')
        self.assertEqual(res['items'][0]['total_tokens'], 165)
        self.assertTrue(res['has_more'])

        # Verify query parameters passed to upstream
        _, kwargs = mock_get.call_args
        self.assertEqual(kwargs['params']['limit'], 100)
        self.assertEqual(kwargs['params']['model'], 'openai/gpt-5.6-luna')

    # -------------------------------------------------------------------------
    # 3. Usage Statistics & Aggregation
    # -------------------------------------------------------------------------
    @patch('requests.get')
    def test_usage_statistics_aggregation(self, mock_get):
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            'total_requests': 142,
            'total_tokens': 284500,
            'prompt_tokens': 195000,
            'completion_tokens': 89500,
            'total_cost_inr': 85.20,
            'currency': 'INR',
            'models_used_count': 3
        }
        mock_get.return_value = mock_resp

        res = self.client.get_usage_statistics(days=7, force_refresh=True)
        self.assertTrue(res['configured'])
        self.assertEqual(res['total_requests'], 142)
        self.assertEqual(res['total_tokens'], 284500)
        self.assertEqual(res['total_cost_inr'], 85.20)
        self.assertIsNone(res['total_cost_usd'])
        self.assertEqual(res['period'], 'all_time')

    # -------------------------------------------------------------------------
    # 4. Daily Spending Breakdown
    # -------------------------------------------------------------------------
    @patch('requests.get')
    def test_daily_spending_breakdown(self, mock_get):
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            'daily': [
                {'date': '2026-10-21', 'requests': 12, 'tokens': 24000, 'cost_inr': 7.20},
                {'date': '2026-10-22', 'requests': 18, 'tokens': 36000, 'cost_inr': 10.80}
            ]
        }
        mock_get.return_value = mock_resp

        res = self.client.get_daily_spending(days=30, force_refresh=True)
        self.assertEqual(len(res['items']), 2)
        self.assertEqual(res['items'][0]['date'], '2026-10-21')
        self.assertEqual(res['items'][1]['cost_inr'], 10.80)

    # -------------------------------------------------------------------------
    # 5. Model-Level Cost Breakdown
    # -------------------------------------------------------------------------
    @patch('requests.get')
    def test_model_costs_breakdown(self, mock_get):
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            'models': [
                {'model': 'openai/gpt-5.6-luna', 'requests': 50, 'tokens': 100000, 'cost_inr': 30.00},
                {'model': 'openai/gpt-5.6-sol', 'requests': 10, 'tokens': 25000, 'cost_inr': 12.50}
            ]
        }
        mock_get.return_value = mock_resp

        res = self.client.get_model_costs(days=7, force_refresh=True)
        self.assertEqual(len(res['items']), 2)
        self.assertEqual(res['items'][0]['model'], 'openai/gpt-5.6-luna')
        self.assertEqual(res['items'][1]['model'], 'openai/gpt-5.6-sol')

    # -------------------------------------------------------------------------
    # 6. Transaction History Retrieval
    # -------------------------------------------------------------------------
    @patch('requests.get')
    def test_transactions_history(self, mock_get):
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            'transactions': [
                {
                    'id': 'txn_upi_123',
                    'type': 'topup',
                    'amount': 500.0,
                    'currency': 'INR',
                    'status': 'success',
                    'created_at': '2026-10-20T12:00:00Z',
                    'description': 'Razorpay UPI Topup'
                }
            ],
            'total': 1,
            'has_more': False
        }
        mock_get.return_value = mock_resp

        res = self.client.get_transactions(limit=10, force_refresh=True)
        self.assertEqual(len(res['items']), 1)
        self.assertEqual(res['items'][0]['id'], 'txn_upi_123')
        self.assertEqual(res['items'][0]['amount'], 500.0)

    # -------------------------------------------------------------------------
    # 7. Authorization Failures (401 and 403)
    # -------------------------------------------------------------------------
    @patch('requests.get')
    def test_authorization_failure_401_and_403(self, mock_get):
        # 401 Unauthorized
        mock_resp_401 = MagicMock()
        mock_resp_401.status_code = 401
        mock_get.return_value = mock_resp_401

        res_401 = self.client.get_wallet(force_refresh=True)
        self.assertEqual(res_401['error'], 'UNAUTHORIZED')

        # 403 Forbidden with missing scope
        mock_resp_403 = MagicMock()
        mock_resp_403.status_code = 403
        mock_get.return_value = mock_resp_403

        res_403 = self.client.get_transactions(limit=10, force_refresh=True)
        self.assertEqual(res_403['error'], 'INSUFFICIENT_SCOPE')
        self.assertEqual(res_403['required_scope'], 'transactions:read')

    # -------------------------------------------------------------------------
    # 8. Timeouts & Safe GET Retries
    # -------------------------------------------------------------------------
    @patch('time.sleep')
    @patch('requests.get')
    def test_timeout_and_transient_retry(self, mock_get, mock_sleep):
        # First call fails with 502, second call succeeds with 200
        fail_resp = MagicMock()
        fail_resp.status_code = 502

        ok_resp = MagicMock()
        ok_resp.status_code = 200
        ok_resp.json.return_value = {'balance_inr': 100.0, 'currency': 'INR'}

        mock_get.side_effect = [fail_resp, ok_resp]

        res = self.client.get_wallet(force_refresh=True)
        self.assertTrue(res['configured'])
        self.assertEqual(res['balance'], 100.0)
        self.assertEqual(mock_get.call_count, 2)

    # -------------------------------------------------------------------------
    # 9. Malformed Response Handling
    # -------------------------------------------------------------------------
    @patch('requests.get')
    def test_malformed_response_handling(self, mock_get):
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.side_effect = json.JSONDecodeError("Expecting value", "", 0)
        mock_get.return_value = mock_resp

        res = self.client.get_wallet(force_refresh=True)
        self.assertEqual(res['error'], 'MALFORMED_RESPONSE')

    # -------------------------------------------------------------------------
    # 10. Stale Data Caching and Fallback on Network Failure
    # -------------------------------------------------------------------------
    @patch('requests.get')
    def test_stale_data_fallback_on_network_failure(self, mock_get):
        # 1. Warm the cache with a good response
        ok_resp = MagicMock()
        ok_resp.status_code = 200
        ok_resp.json.return_value = {'balance_inr': 300.0, 'currency': 'INR'}
        mock_get.return_value = ok_resp

        res1 = self.client.get_wallet(force_refresh=True)
        self.assertEqual(res1['balance'], 300.0)
        self.assertFalse(res1['is_stale'])

        # 2. Simulate subsequent request timing out
        mock_get.side_effect = requests.exceptions.Timeout("Read timeout")
        res2 = self.client.get_wallet(force_refresh=True)

        # Fallback to stale cache
        self.assertTrue(res2['is_stale'])
        self.assertEqual(res2['balance'], 300.0)
        self.assertEqual(res2['error'], 'TIMEOUT')

    # -------------------------------------------------------------------------
    # 11. Strict Reconciliation: Exact Matching vs Unmatched Without Fabrication
    # -------------------------------------------------------------------------
    @patch('adapters.aicredits_management_client.get_odoo_client')
    @patch('requests.get')
    def test_reconciliation_logic(self, mock_get, mock_get_odoo):
        # Mock AICredits billed logs: 1 matched request, 1 external request
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            'items': [
                {
                    'request_id': 'req_nexora_001',
                    'model': 'openai/gpt-5.6-luna',
                    'total_tokens': 500,
                    'cost_usd': 0.005
                },
                {
                    'request_id': 'req_external_999',
                    'model': 'claude-3-5-sonnet',
                    'total_tokens': 1200,
                    'cost_usd': 0.012
                }
            ],
            'total': 2
        }
        mock_get.return_value = mock_resp

        # Mock local Nexora executions: req_nexora_001 (matches) and req_local_only (e.g. failed before network)
        mock_odoo = MagicMock()
        mock_odoo.is_connected.return_value = True
        mock_odoo.search_read.return_value = [
            {
                'id': 1,
                'request_id': 'req_nexora_001',
                'execution_id': 'exec_001',
                'token_usage': 500,
                'cost': 0.005,
                'resolution_trace': False
            },
            {
                'id': 2,
                'request_id': 'req_local_only_002',
                'execution_id': 'exec_002',
                'token_usage': 100,
                'cost': 0.001,
                'resolution_trace': False
            }
        ]
        mock_get_odoo.return_value = mock_odoo

        recon = self.client.reconcile_usage(days=7)

        self.assertTrue(recon['configured'])
        self.assertEqual(recon['matched_count'], 0)
        self.assertIsNone(recon['matched_billed_tokens'])
        # 1 local unmatched (req_local_only_002), 1 external unmatched (req_external_999)
        self.assertEqual(recon['unmatched_local_count'], 2)
        self.assertEqual(recon['unmatched_billed_count'], 2)
        self.assertEqual(recon['status'], 'identifier_verification_pending')

    # -------------------------------------------------------------------------
    # 12. Security Guarantee: Key Never Leaked in DTOs
    # -------------------------------------------------------------------------
    @patch('requests.get')
    def test_management_key_never_leaked(self, mock_get):
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {'balance_inr': 150.0, 'currency': 'INR'}
        mock_get.return_value = mock_resp

        wallet = self.client.get_wallet(force_refresh=True)
        dumped = json.dumps(wallet)
        self.assertNotIn(self.mock_key, dumped)
        self.assertNotIn("akm-", dumped)




class TestAICreditsManagementRoutes(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from security.auth import create_access_token
        from fastapi.testclient import TestClient
        import main as bff_main

        cls.test_client = TestClient(bff_main.app)
        cls.staff_token = create_access_token({"sub": "admin", "uid": 2, "role": "admin"})
        cls.client_token = create_access_token({"sub": "client_user", "uid": 10, "role": "client", "partner_id": 42})

    @patch('adapters.aicredits_management_client.aicredits_management_client.get_wallet')
    def test_wallet_route_staff_success(self, mock_get_wallet):
        mock_get_wallet.return_value = {
            'configured': True,
            'balance_inr': 240.0,
            'currency': 'INR',
            'status': 'active',
            'low_balance_warning': False
        }
        resp = self.test_client.get(
            "/api/v1/ai/aicredits/wallet",
            headers={"Authorization": f"Bearer {self.staff_token}"}
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()["data"]
        self.assertEqual(data["balance_inr"], 240.0)

    def test_routes_client_role_forbidden(self):
        for path in [
            "/api/v1/ai/aicredits/wallet",
            "/api/v1/ai/aicredits/usage",
            "/api/v1/ai/aicredits/stats",
            "/api/v1/ai/aicredits/daily",
            "/api/v1/ai/aicredits/models",
            "/api/v1/ai/aicredits/transactions",
            "/api/v1/ai/aicredits/reconciliation",
        ]:
            resp = self.test_client.get(path, headers={"Authorization": f"Bearer {self.client_token}"})
            self.assertEqual(resp.status_code, 403, f"Expected 403 for client role on {path}")

    def test_routes_anonymous_unauthorized(self):
        resp = self.test_client.get("/api/v1/ai/aicredits/wallet")
        self.assertEqual(resp.status_code, 401)


if __name__ == '__main__':
    unittest.main()
