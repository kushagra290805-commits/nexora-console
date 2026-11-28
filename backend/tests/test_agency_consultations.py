import sys
from pathlib import Path
from unittest.mock import MagicMock
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
sys.path.insert(0,str(Path(__file__).parents[1]))
from api import consultation_routes as routes
from security.auth import get_current_user

PAYLOAD={'submission_key':'a82da92e-60ae-40e5-a605-c270b74aba58','name':'Synthetic test','email':'synthetic@example.invalid',
 'organization':'Synthetic agency client','category':'webapp','timeline':'exploratory','description':'A synthetic consultation description for boundary verification.','consent':True,'website':''}

@pytest.fixture
def boundary(monkeypatch):
 app=FastAPI();app.include_router(routes.public_consultations);app.include_router(routes.admin_consultations)
 owner=MagicMock();owner.call.return_value={'receipt':'synthetic-receipt','duplicate':False}
 monkeypatch.setattr(routes,'get_odoo_client',lambda:owner);monkeypatch.setattr(routes,'admission',routes.IntakeAdmission())
 monkeypatch.setattr(routes.settings,'PUBLIC_WEBSITE_ORIGINS',['http://127.0.0.1:5174'])
 return app,TestClient(app),owner

def test_receipt_follows_successful_owner_return(boundary):
 _,client,owner=boundary
 response=client.post('/consultations',json=PAYLOAD,headers={'Origin':'http://127.0.0.1:5174'})
 assert response.status_code==201 and response.json()['status']=='received'
 assert owner.call.call_args.args[1]=='submit_consultation'
 assert owner.call.call_args.args[2][0]['consent'] is True

@pytest.mark.parametrize('bad',[{'consent':False},{'consent':1},{'website':'bot'}, {'description':'tiny'}, {'unknown':'extra'}])
def test_invalid_submission_does_not_reach_owner(boundary,bad):
 _,client,owner=boundary
 assert client.post('/consultations',json={**PAYLOAD,**bad},headers={'Origin':'http://127.0.0.1:5174'}).status_code==422
 owner.call.assert_not_called()

def test_origin_and_size_limits(boundary):
 _,client,owner=boundary
 assert client.post('/consultations',json=PAYLOAD,headers={'Origin':'https://unrelated.invalid'}).status_code==403
 assert client.post('/consultations',content=b'x'*17000,headers={'Origin':'http://127.0.0.1:5174','Content-Type':'application/json'}).status_code==413
 owner.call.assert_not_called()

def test_unconfirmed_backend_never_returns_success_or_exception_body(boundary):
 _,client,owner=boundary;owner.call.side_effect=RuntimeError('private credentials and submitted data')
 response=client.post('/consultations',json=PAYLOAD,headers={'Origin':'http://127.0.0.1:5174'})
 assert response.status_code==503 and 'receipt' not in response.json()
 assert 'private credentials' not in response.text

@pytest.mark.parametrize('role,expected',[(None,401),('developer',403),('viewer',403),('client',403),('admin',200)])
def test_administrator_inbox_denies_other_roles(boundary,role,expected):
 app,client,owner=boundary
 if role:app.dependency_overrides[get_current_user]=lambda:{'role':role,'uid':9}
 owner.search_read.return_value=[]
 assert client.get('/consultations').status_code==expected

def test_rate_admission_is_bounded_and_rejects_excess(boundary):
 _,client,owner=boundary
 for _ in range(20):assert client.post('/consultations',json={**PAYLOAD,'consent':False},headers={'Origin':'http://127.0.0.1:5174'}).status_code==422
 assert client.post('/consultations',json=PAYLOAD,headers={'Origin':'http://127.0.0.1:5174'}).status_code==429
 owner.call.assert_not_called()

def test_existing_idempotency_result_and_conflict(boundary):
 _,client,owner=boundary;owner.call.return_value={'receipt':'retained','duplicate':True}
 response=client.post('/consultations',json=PAYLOAD,headers={'Origin':'http://127.0.0.1:5174'})
 assert response.json()['duplicate'] is True
 owner.call.return_value={'error':'idempotency_conflict'}
 assert client.post('/consultations',json=PAYLOAD,headers={'Origin':'http://127.0.0.1:5174'}).status_code==409
