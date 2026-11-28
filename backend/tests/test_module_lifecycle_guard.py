"""The BFF transport must not manufacture module lifecycle states."""
import os,sys
from pathlib import Path
from unittest.mock import patch,MagicMock
import pytest
os.environ.setdefault('DEBUG','true')
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from adapters.odoo_client import OdooClient

@pytest.mark.parametrize('method,args,kwargs',[
 ('write',[[1],{'state':'installed'}],{}),
 ('create',[{'name':'test','state':'installed'}],{}),
 ('create',[[{'name':'test','state':'installed'}]],{}),
 ('write',[],{'ids':[1],'vals':{'state':'installed'}}),
])
def test_direct_module_state_is_rejected_before_network(method,args,kwargs):
 client=OdooClient.__new__(OdooClient)
 with patch('urllib.request.urlopen') as network:
  with pytest.raises(ValueError,match='supported Odoo lifecycle'):
   client.execute_kw('ir.module.module',method,args,kwargs)
  network.assert_not_called()

@pytest.mark.parametrize('model,method,args',[
 ('ir.module.module','button_install',[[1]]),
 ('ir.module.module','button_immediate_uninstall',[[1]]),
 ('ir.module.module','write',[[1],{'application':False}]),
 ('nexora.generation_job','write',[[1],{'status':'pending'}]),
])
def test_supported_operations_are_not_blocked(model,method,args):
 client=OdooClient.__new__(OdooClient);client.session_id='test-session';client.url='http://local.invalid';client.timeout=1
 response=MagicMock();response.read.return_value=b'{"result":true}'
 with patch('urllib.request.urlopen') as network:
  network.return_value.__enter__.return_value=response
  assert client.execute_kw(model,method,args) is True
  network.assert_called_once()
