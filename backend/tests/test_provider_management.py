"""Focused, network-free tests of the Console provider boundary and actual registry methods.
The registry method harness uses a durable fake record, not a live Odoo database.
"""
import ast
import json
import os
import sys
from pathlib import Path
from types import SimpleNamespace, ModuleType
from unittest.mock import MagicMock, patch
import pytest
from cryptography.fernet import Fernet

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / 'nexora-console/backend'))
os.environ.setdefault('DEBUG', 'true')
os.environ.setdefault('JWT_SECRET', 'provider-tests-only-secret-at-least-32-characters')
from services.provider_configuration_service import ProviderConfigurationService
from adapters.provider_adapter import ProviderAdapter
from adapters.aicredits_management_client import AICreditsManagementClient
from adapters.ai_operations_adapter import AIOperationsAdapter
from security.auth import create_access_token


def registry_methods():
    path = ROOT / 'custom-addons/agency/nexora_studio/models/provider_registry.py'
    tree = ast.parse(path.read_text(encoding='utf-8-sig'))
    cls = next(n for n in tree.body if isinstance(n, ast.ClassDef) and n.name == 'NexoraProviderRegistry')
    methods = [n for n in cls.body if isinstance(n, ast.FunctionDef) and n.name in
               {'configure_from_console', '_resolve_credential', '_require_provider_admin', '_console_actor'}]
    for method in methods:
        method.decorator_list = []
    namespace = {'__package__': 'provider_test.models', 'json': json,
                 'exceptions': SimpleNamespace(AccessError=PermissionError, ValidationError=ValueError)}
    exec(compile(ast.Module(body=methods, type_ignores=[]), str(path), 'exec'), namespace)
    return type('RegistryMethods', (), {n.name: namespace[n.name] for n in methods})


class Record(registry_methods()):
    id = 7
    category = 'ai'
    provider_id = 'ai_credits'
    def __init__(self, store=None):
        self.store = store if store is not None else {}
        self.env = MagicMock()
        self.env.su = False
        self.env.user.has_group.return_value = True
        self.actor = SimpleNamespace(id=2, get_nexora_role=lambda uid: 'admin')
        self.env['res.users'].sudo().browse().exists.return_value = self.actor
    def ensure_one(self): pass
    def sudo(self): return self
    def __getitem__(self, key): return self.store.get(key)
    def write(self, values): self.store.update(values)


@pytest.fixture
def crypto():
    module = ModuleType('provider_test.services.connector.credentials.odoo_secrets_provider')
    cipher = Fernet(Fernet.generate_key())
    module._get_fernet = lambda: cipher
    with patch.dict(sys.modules, {module.__name__: module}):
        yield cipher


def test_credentials_save_replace_preserve_clear_restart(crypto):
    record = Record()
    record.configure_from_console({'management_key': 'akm-first', 'api_key': 'sk-first'}, 2)
    assert 'akm-first' not in json.dumps(record.store)
    assert 'sk-first' not in json.dumps(record.store)
    assert record._resolve_credential('management_key') == 'akm-first'
    before = dict(record.store)
    record.configure_from_console({'management_key': '', 'api_key': '   '}, 2)
    assert record.store == before
    record.configure_from_console({'management_key': 'akm-second'}, 2)
    restarted = Record(record.store)
    assert restarted._resolve_credential('management_key') == 'akm-second'
    assert restarted._resolve_credential('api_key') == 'sk-first'
    restarted.configure_from_console({'clear_management_key': True, 'clear_api_key': True}, 2)
    assert restarted._resolve_credential('management_key') == ''
    assert restarted._resolve_credential('api_key') == ''
    calls = str(record.env['nexora.provider.audit.log'].sudo().create.call_args_list)
    assert 'akm-first' not in calls and 'sk-first' not in calls


def test_registry_denies_nonadmin_and_invalid_actor(crypto):
    record = Record()
    record.env.user.has_group.return_value = False
    with pytest.raises(PermissionError): record.configure_from_console({'is_active': False}, 2)
    record.env.user.has_group.return_value = True
    record.actor.get_nexora_role = lambda uid: 'developer'
    with pytest.raises(PermissionError): record.configure_from_console({}, 2)


@pytest.mark.parametrize('values', [{'management_key': 'sk-inference'}, {'management_key': 'akm-secret', 'clear_management_key': True}, {'management_key': 'akm-bad\nkey'}, {'unknown': True}, {'base_url': 'https://attacker.invalid'}, {'executor_model': 'not-in-catalog'}])
def test_registry_validates_before_write(values, crypto):
    record = Record()
    record.env['nexora.ai_model_catalog'].search.return_value = False
    with pytest.raises(ValueError): record.configure_from_console(values, 2)
    assert not record.store


def test_encryption_unavailable_does_not_store_plaintext():
    module = ModuleType('provider_test.services.connector.credentials.odoo_secrets_provider')
    module._get_fernet = MagicMock(side_effect=RuntimeError('Missing encryption configuration'))
    record = Record()
    with patch.dict(sys.modules, {module.__name__: module}), pytest.raises(RuntimeError):
        record.configure_from_console({'management_key': 'akm-secret'}, 2)
    assert record.store == {}


def test_environment_precedence_masking_and_no_divergent_save():
    service = ProviderConfigurationService()
    client = MagicMock()
    client.search_read.return_value = []
    reg = {'id': 7, 'provider_id': 'ai_credits', 'api_key': 'sk-secret', 'management_key': 'akm-stored'}
    with patch.object(service, '_registry', return_value=(client, reg)), patch.dict(os.environ,
        {'AICREDITS_MANAGEMENT_KEY': 'akm-primary', 'NEXORA_AICREDITS_MANAGEMENT_KEY': 'akm-secondary'}):
        assert service.get_provider_raw_management_key('ai_credits') == 'akm-primary'
        data = service.get_provider_config('ai_credits')
        assert data['management_key_source'] == 'environment'
        assert data['has_management_key'] is True
        assert 'akm-' not in json.dumps(data) and 'sk-secret' not in json.dumps(data)
        with pytest.raises(ValueError): service.save_provider_config('ai_credits', {'management_key': 'akm-replace'}, {'uid': 2})
        client.call.assert_not_called()


@pytest.mark.parametrize('code,state', [(200,'healthy_tested_operation'), (401,'authentication_failure'),
    (403,'permission_failure'), (404,'unsupported_capability'), (429,'rate_limited'), (503,'provider_unavailable')])
def test_health_classification_no_paid_inference(code, state):
    adapter = ProviderAdapter()
    response = MagicMock(status_code=code)
    response.json.return_value = {'data': []}
    with patch.object(adapter, 'get_provider_raw_key', return_value='sk-secret'), patch('requests.get', return_value=response) as get:
        result = adapter.test_connection('ai_credits')
    assert result['health_state'] == state
    assert get.call_args.args[0].endswith('/models')
    assert get.call_args.kwargs['allow_redirects'] is False
    assert 'sk-secret' not in json.dumps(result)


def test_untested_stale_and_not_configured():
    service = ProviderConfigurationService()
    client = MagicMock()
    for key, checked, expected in [('',None,'not_configured'), ('secret',None,'configured_untested'), ('secret','2000-01-01 00:00:00','unknown_stale')]:
        with patch.object(service, '_registry', return_value=(client, {'api_key':key, 'last_checked':checked, 'health_status':'healthy_tested_operation'})):
            assert service.get_provider_config('ai_credits')['health_state'] == expected


def test_unknown_usage_and_reported_model_is_not_identity():
    row = {'provider':'ai_credits', 'model':'configured', 'requested_model':'requested', 'resolved_model':'configured',
           'reported_model':'configured', 'usage_source':'unavailable', 'token_usage':0, 'status':'success'}
    result = AIOperationsAdapter()._compute_record_economics(row, {})
    assert result['requested_model'] == 'requested'
    assert result['selected_model'] == 'configured'
    assert result['reported_model'] == 'configured'
    assert result['is_confirmed'] is False
    assert result['total_tokens'] is None


@pytest.fixture
def http():
    # Mount the real routes with no startup lifecycle or Odoo traffic.
    from fastapi import FastAPI
    from fastapi.testclient import TestClient
    with patch('adapters.odoo_client.get_odoo_client', return_value=MagicMock()):
        from api.routes import router
    app = FastAPI()
    app.include_router(router, prefix='/api/v1')
    return TestClient(app)


@pytest.mark.parametrize('role', ['developer','viewer','client','none'])
def test_mutations_checks_billing_and_audit_deny_nonadmin(http, role):
    token = create_access_token({'sub':'test', 'uid':2, 'role':role})
    headers = {'Authorization':'Bearer '+token}
    with patch('services.provider_configuration_service.provider_configuration_service.save_provider_config') as save:
        assert http.put('/api/v1/providers/ai_credits', json={'management_key':'akm-secret'}, headers=headers).status_code == 403
        assert http.post('/api/v1/providers/ai_credits/test', headers=headers).status_code == 403
        for path in ('wallet','usage','stats','daily','models','transactions','reconciliation','requests/test'):
            assert http.get('/api/v1/ai/aicredits/'+path, headers=headers).status_code == 403
        assert http.get('/api/v1/providers/audit/recent', headers=headers).status_code == 403
        save.assert_not_called()


@pytest.mark.parametrize('role', ['admin','super_admin'])
def test_admin_can_save_and_actor_is_server_supplied(http, role):
    token = create_access_token({'sub':'test', 'uid':2, 'role':role})
    with patch('services.provider_configuration_service.provider_configuration_service.save_provider_config') as save, patch('api.routes.provider_adapter.get_provider', return_value={'has_management_key':True}):
        res = http.put('/api/v1/providers/ai_credits', json={'management_key':'akm-secret'}, headers={'Authorization':'Bearer '+token})
        assert res.status_code == 200
        assert save.call_args.args[2]['uid'] == 2
        assert 'akm-secret' not in res.text


def test_invalid_values_do_not_echo_credentials(http):
    token = create_access_token({'sub':'test', 'uid':2, 'role':'admin'})
    response = http.put('/api/v1/providers/ai_credits', json={'management_key':['akm-do-not-echo']}, headers={'Authorization':'Bearer '+token})
    assert response.status_code == 400 and 'akm-do-not-echo' not in response.text


def test_invalid_management_format_is_actionable_before_rpc(http):
    token = create_access_token({'sub':'test', 'uid':2, 'role':'admin'})
    with patch('services.provider_configuration_service.provider_configuration_service.save_provider_config') as save:
        response = http.put('/api/v1/providers/ai_credits', json={'management_key':'invalid-format-verification'}, headers={'Authorization':'Bearer '+token})
    assert response.status_code == 400
    assert 'must start with akm-' in response.json()['detail']
    assert 'invalid-format-verification' not in response.text
    save.assert_not_called()


@pytest.mark.parametrize('role', ['developer','viewer','client','none'])
def test_project_lead_management_is_admin_only(http, role):
    token = create_access_token({'sub':'test', 'uid':2, 'role':role})
    headers = {'Authorization':'Bearer '+token}
    with patch('api.routes.client_env_adapter.configure_lead_binding') as configure, patch('api.routes.client_env_adapter.get_lead_binding') as read:
        assert http.get('/api/v1/projects/989/lead-environment', headers=headers).status_code == 403
        assert http.put('/api/v1/projects/989/lead-environment', json={'environmentId':44}, headers=headers).status_code == 403
        assert http.post('/api/v1/projects/989/lead-environment/44/credential', headers=headers).status_code == 403
        assert http.post('/api/v1/projects/989/lead-environment/44/credential/rotate', headers=headers).status_code == 403
        configure.assert_not_called()
        read.assert_not_called()


@pytest.mark.parametrize('payload', [{'environmentId':'44'}, {'environmentId':True}, {'environmentId':0}])
def test_project_lead_binding_validates_integer_environment(http, payload):
    token = create_access_token({'sub':'test', 'uid':2, 'role':'admin'})
    with patch('api.routes.client_env_adapter.configure_lead_binding') as configure:
        response = http.put('/api/v1/projects/989/lead-environment', json=payload,
                            headers={'Authorization':'Bearer '+token})
    assert response.status_code == 422
    configure.assert_not_called()


def test_lead_management_anonymous_and_cross_project_denied(http):
    assert http.get('/api/v1/projects/989/lead-environment').status_code == 401
    from adapters.client_environment_adapter import ClientEnvironmentAdapter
    from fastapi import HTTPException
    adapter=ClientEnvironmentAdapter();client=MagicMock()
    client.read.return_value=[{'project_id':[986,'Other project']}]
    with patch.object(adapter,'_require_project_exists'), patch('adapters.client_environment_adapter.get_odoo_client',return_value=client):
        with pytest.raises(HTTPException) as denied:
            adapter.configure_lead_binding(989,921,{'uid':2,'role':'admin'},'bind')
    assert denied.value.status_code==403
    client.call.assert_not_called()


def test_lead_configuration_response_allowlists_metadata():
    from adapters.client_environment_adapter import ClientEnvironmentAdapter
    adapter=ClientEnvironmentAdapter();client=MagicMock()
    client.read.return_value=[{'project_id':[989,'Fixture']}]
    client.call.side_effect=[{'operation':'credential_issued','token':'mock-private-token'},
                            {'environment_id':44,'has_token':True,'has_active_token':True,'token':'mock-private-token'}]
    with patch.object(adapter,'_require_project_exists'),patch('adapters.client_environment_adapter.get_odoo_client',return_value=client):
        result=adapter.configure_lead_binding(989,44,{'uid':2,'role':'admin'},'issue')
    assert result['hasCredential'] is True
    assert 'mock-private-token' not in json.dumps(result)


def test_lead_input_requires_strict_consent():
    from api.client_routes import LeadInput
    from pydantic import ValidationError
    for payload in ({'name':'Synthetic'}, {'name':'Synthetic','consent':'yes'}, {'name':'Synthetic','consent':True,'environmentId':921}):
        with pytest.raises(ValidationError):LeadInput(**payload)

@pytest.mark.parametrize('payload,expected', [({'input_tokens':10,'output_tokens':3}, (10,3,13)),
    ({'total_tokens':8}, (None,None,8)), ({'input_tokens':10}, (10,None,None)), ({}, (None,None,None))])
def test_actual_adapter_usage_formats_and_attribution(payload, expected):
    # Execute the real adapter method with only the network boundary replaced.
    path = ROOT / 'custom-addons/agency/nexora_studio/services/ai/generic_openai_adapter.py'
    tree = ast.parse(path.read_text(encoding='utf-8-sig'))
    cls = next(n for n in tree.body if isinstance(n, ast.ClassDef) and n.name == 'GenericOpenAIAdapter')
    method = next(n for n in cls.body if isinstance(n, ast.FunctionDef) and n.name == 'chat_completion')
    method.decorator_list = []
    namespace = {'_logger': MagicMock()}
    exec(compile(ast.Module(body=[method], type_ignores=[]), str(path), 'exec'), namespace)
    response = MagicMock()
    response.json.return_value = {'id':'observed-response-id', 'model':'reported', 'usage':payload,
                                  'choices':[{'message':{'content':'ok'}}]}
    adapter = SimpleNamespace(resolve_provider_input=lambda **kw: SimpleNamespace(base_url='https://unused.invalid'),
                              _http_post=MagicMock(return_value=response))
    result = namespace['chat_completion'](adapter, [{'role':'user','content':'test'}], model='resolved')
    assert (result['prompt_tokens'], result['completion_tokens'], result['total_tokens']) == expected
    assert result['model'] == 'resolved' and result['reported_model'] == 'reported'
    assert result['provider_response_id'] == 'observed-response-id'
    assert result['usage_source'] == ('unavailable' if not payload else 'provider_reported')


@pytest.mark.parametrize('payload', [[], {'balance_inr':'nan'}, {}, {'transactions':{}}, {'items':[None]}])
def test_management_malformed_schema(payload):
    management = AICreditsManagementClient(management_key='akm-test')
    response = MagicMock(status_code=200)
    response.json.return_value = payload
    with patch('requests.get',return_value=response):
        result = management.get_wallet()
    assert result['error'] == 'MALFORMED_RESPONSE'


def test_management_pagination_paths_missing_usage_and_no_conversion():
    management = AICreditsManagementClient(management_key='akm-test')
    response = MagicMock(status_code=200)
    response.json.return_value = {'items':[{'request_id':'b1','input_tokens':10,'cost_inr':5}], 'total':150}
    with patch('requests.get',return_value=response) as get:
        result = management.get_usage_logs(limit=100,offset=100)
        assert get.call_args.kwargs['params'] == {'page':2,'limit':100}
        assert '/api/v1/mgmt/usage' in get.call_args.args[0]
        row = result['items'][0]
        assert row['total_tokens'] is None and row['completion_tokens'] is None and row['cost_usd'] is None
        management.get_request_details('bill-1')
        assert get.call_args.args[0].endswith('/mgmt/requests/bill-1')


def test_cache_cannot_cross_credentials_or_return_old_account_on_auth_error():
    management = AICreditsManagementClient(management_key='akm-one')
    response = MagicMock(status_code=200)
    response.json.return_value = {'balance_inr':5, 'currency':'INR'}
    with patch('requests.get',return_value=response):
        assert management.get_wallet()['balance'] == 5
        response.status_code = 403
        assert 'balance' not in management.get_wallet(force_refresh=True)
        management._custom_key = 'akm-two'
        assert 'balance' not in management.get_wallet()


def test_reconciliation_bounded_exact_verified_ids_and_duplicate_billing_rows():
    management = AICreditsManagementClient(management_key='akm-test')
    local = MagicMock()
    local.search_read.return_value = [
        {'id':1,'execution_id':'local1', 'resolution_trace':json.dumps({'aicredits_billed_request_id':'bill-1','billing_identifier_verified':True})},
        {'id':2,'execution_id':'bill-2','request_id':'bill-2','resolution_trace':'{}'}]
    with patch('adapters.aicredits_management_client.get_odoo_client',return_value=local), patch.object(management,'get_usage_logs',return_value={
        'items':[{'request_id':'bill-1','total_tokens':3},{'request_id':'bill-1','total_tokens':3},{'request_id':'bill-2','total_tokens':4}], 'has_more':False}):
        result = management.reconcile_usage()
        assert result['matched_count'] == 1 and result['matched_billed_tokens'] == 3
        assert result['unmatched_billed_count'] == 1
        assert result['total_billed_records'] == 2
    with patch('adapters.aicredits_management_client.get_odoo_client',return_value=local), patch.object(management,'get_usage_logs',return_value={'items':[], 'has_more':True}) as pages:
        result = management.reconcile_usage()
        assert result['partial'] is True and pages.call_count == 5

@pytest.mark.parametrize('body', ['"akm-secret-must-not-echo"', '{"management_key":', '["akm-secret-must-not-echo"]'])
def test_malformed_configuration_payload_is_sanitized(http, body):
    token = create_access_token({'sub':'test','uid':2,'role':'admin'})
    response = http.put('/api/v1/providers/ai_credits', content=body,
        headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'})
    assert response.status_code == 400
    assert 'akm-secret' not in response.text
