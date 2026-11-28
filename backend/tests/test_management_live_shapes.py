"""Regression fixtures for field names observed in authenticated Management GETs.
Values are synthetic; these tests do not call the provider.
"""
from unittest.mock import MagicMock,patch
import os,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
os.environ.setdefault('DEBUG','true')
from adapters.aicredits_management_client import AICreditsManagementClient

def invoke(payload,method,*args):
    client=AICreditsManagementClient(management_key='akm-synthetic-test')
    response=MagicMock(status_code=200)
    response.json.return_value=payload
    with patch('requests.get',return_value=response):
        return getattr(client,method)(*args)

def test_aggregate_cost_preserves_unknown_currency_and_missing_tokens():
    result=invoke({'total_requests':2,'total_tokens':7,'total_cost':1.25},'get_usage_statistics')
    assert result['error'] is None and result['reported_cost']==1.25
    assert result['cost_currency'] is None
    assert result['total_cost_inr'] is None and result['total_cost_usd'] is None
    assert result['prompt_tokens'] is None and result['completion_tokens'] is None

def test_live_daily_array_preserves_unknown_unit():
    result=invoke({'daily_usage':[{'date':'2026-10-01','cost':0}]},'get_daily_spending')
    assert result['error'] is None
    assert result['items'][0]['reported_cost']==0
    assert result['items'][0]['cost_inr'] is None and result['items'][0]['cost_currency'] is None

def test_live_model_array_does_not_invent_usage():
    result=invoke({'model_costs':[{'model':'observed','cost':2}]},'get_model_costs')
    row=result['items'][0]
    assert result['error'] is None and row['reported_cost']==2
    assert row['total_tokens'] is None and row['total_requests'] is None
    assert row['cost_inr'] is None and row['cost_currency'] is None

def test_nested_request_detail_and_explicit_latency_units():
    result=invoke({'data':{'id':'billed-1','model':'observed','total_tokens':7,'cost_inr':0,'generation_time_ms':1250,'finish_reason':'stop'}},'get_request_details','billed-1')
    assert result['error'] is None and result['id']=='billed-1'
    assert result['latency']==1.25 and result['generation_time_ms']==1250
    assert result['status'] is None and result['finish_reason']=='stop'
    assert result['prompt_tokens'] is None and result['cost_usd'] is None

def test_missing_detail_identity_is_malformed():
    assert invoke({'data':{}},'get_request_details','billed-1')['error']=='MALFORMED_RESPONSE'

def test_negative_transaction_amount_survives():
    result=invoke({'transactions':[{'id':'t1','amount':-2}], 'page':1,'total_pages':1},'get_transactions')
    assert result['items'][0]['amount']==-2 and result['items'][0]['currency'] is None

def test_unknown_statistics_is_not_success():
    assert invoke({'unexpected':1},'get_usage_statistics')['error']=='MALFORMED_RESPONSE'
