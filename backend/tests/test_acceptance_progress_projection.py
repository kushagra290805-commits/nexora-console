import sys
from pathlib import Path
from unittest.mock import MagicMock, patch
import json
import pytest
from pydantic import ValidationError
sys.path.insert(0,str(Path(__file__).parents[1]))
from utils.runtime_events import event_observation,review_result
from adapters.preview_adapter import PreviewAdapter
from api.client_routes import LeadInput

def test_progress_projection_preserves_correlation_and_pending_commit():
    row={'runtime_type':'generation_progress','message':json.dumps({'message':'SIMULATED stage started','generation_id':'sim-fixture','correlation_id':'sim-fixture','stage':'Planning','observation':'EngineStarted','business_commit_confirmed':False,'simulated':True,'unwanted':'not projected'})}
    message,metadata=event_observation(row)
    assert message=='SIMULATED stage started'
    assert metadata['correlation_id']=='sim-fixture'
    assert metadata['business_commit_confirmed'] is False
    assert 'unwanted' not in metadata

def test_historical_fourth_materialization_is_explicitly_unevaluated():
    historical=review_result(json.dumps({'review_result':{'decision':'failed','reason':'budget_exhausted','attempt':4,'contract_valid':True,'findings_count':2}}))
    assert historical['artifact_review_state']=='unevaluated'
    assert historical['reviewed_attempt']==0 and historical['last_reviewed_attempt']==3
    assert historical['historical_budget_marker'] is True and historical['artifact_identity'] is None
    current=review_result(json.dumps({'review_result':{'decision':'failed','reason':'budget_exhausted','attempt':3,'contract_valid':True,'artifact_review_state':'reviewed_rejected','reviewed_attempt':3}}))
    assert current['artifact_review_state']=='reviewed_rejected' and not current.get('historical_budget_marker')

@pytest.mark.parametrize('message',['not-json','[]','{}'])
def test_malformed_progress_does_not_invent_metadata(message):
    assert event_observation({'runtime_type':'generation_progress','message':message})==(message,None)

def test_retained_url_does_not_turn_stopped_preview_green():
    client=MagicMock();client.read.return_value=[{'runtime_state':'stopped','runtime_health':'degraded'}]
    client.search_read.side_effect=[[{'id':1,'status':'stopped','health':'healthy','endpoint':'http://127.0.0.1:3000'}],[{'preview_url':'http://127.0.0.1:3000'}]]
    with patch('adapters.preview_adapter.get_odoo_client',return_value=client):result=PreviewAdapter().get_preview_status(1)
    assert result=={'previewUrl':None,'status':'stopped','health':'unknown'}

def test_running_preview_does_not_invent_health():
    client=MagicMock();client.read.return_value=[{'runtime_state':'running','runtime_health':'unknown'}]
    client.search_read.side_effect=[[{'id':1,'status':'running','health':'unknown','endpoint':'http://127.0.0.1:3000'}],[]]
    with patch('adapters.preview_adapter.get_odoo_client',return_value=client):result=PreviewAdapter().get_preview_status(1)
    assert result['health']=='unknown'

def test_consent_input_remains_boolean_not_truthy_text():
    assert LeadInput(name='Synthetic',consent=True).consent is True
    with pytest.raises(ValidationError):LeadInput(name='Synthetic',consent='yes')
