"""Local disposable React review save. Not the draft file API."""
import os
from fastapi import HTTPException
from security import human_save_session as native

MODEL='nexora.builder_session'

def enabled(uid, session_id):
    return (os.environ.get('NEXORA_REVIEW_FIXTURE_ENABLED')=='1'
            and os.environ.get('NEXORA_REVIEW_FIXTURE_SESSION')==str(session_id)
            and native.enabled(uid))

def _call(url, actor, session_id, method, *args):
    uid, ref = actor.get('uid'), actor.get('human_save_ref')
    if not enabled(uid, session_id):
        raise HTTPException(404, 'Review fixture not enabled')
    if not isinstance(ref,str) or not native._ID.fullmatch(ref) or type(uid) is not int:
        raise native._reauth_required()
    store = native.PgSaveSessionStore()
    sid = store.find(ref,uid)
    if not sid or not native._ID.fullmatch(sid):
        raise native._reauth_required()
    try:
        result,_=native._exchange(url,'/web/dataset/call_kw/'+MODEL+'/'+method,
            {'model':MODEL,'method':method,'args':[[session_id],*args,uid],'kwargs':{}},sid)
    except HTTPException as exc:
        if exc.status_code==401:
            store.revoke(ref,uid)
            raise native._reauth_required() from exc
        raise
    if not isinstance(result,dict):
        raise HTTPException(503,'Odoo did not confirm review fixture status.')
    return result

def status(url, actor, session_id):
    result = _call(url,actor,session_id,'get_console_review_fixture')
    if not _admitted_head(result.get('frontend_revision_id')):
        raise HTTPException(503,'Odoo did not confirm review fixture status.')
    return {'frontend_revision_id':result['frontend_revision_id']}

def _admitted_head(value):
    return type(value) is int and value>=0

def save(url, actor, session_id, copy, expected):
    if not _admitted_head(expected) or type(copy) is not dict or set(copy)!={'home','details'} or any(
            type(value) is not str or not 1<=len(value)<=120 or not value.isprintable() or not value.strip()
            for value in copy.values()):
        raise HTTPException(422,'Enter two short headings for this test save.')
    result = _call(url,actor,session_id,'save_console_review_fixture',copy,expected)
    version, revision = result.get('version_id'), result.get('frontend_revision_id')
    if result.get('status')!='review_pending' or any(type(v) is not int or v<=0 for v in (version,revision)) or revision==expected:
        raise HTTPException(503,'The review save outcome is unconfirmed. Check status before retrying.')
    return {'status':'review_pending','version_id':version,'frontend_revision_id':revision}
