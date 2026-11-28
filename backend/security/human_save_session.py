"""Scoped native Odoo user-session bridge; never falls back to service login."""
import os
import re
from secrets import token_urlsafe
from urllib.parse import urlparse

import requests
from fastapi import HTTPException
from .pg_save_session import PgSaveSessionStore

_TTL = 20 * 60
_ID = re.compile(r'^[A-Za-z0-9_-]{20,256}$')

def enabled(uid):
    if os.environ.get('NEXORA_STAGE_HUMAN_SAVE') != '1':
        return False
    raw = os.environ.get('NEXORA_SAVE_CANARY_UIDS', '').strip()
    if raw == '*':
        return type(uid) is int and uid > 0
    parts = [part.strip() for part in raw.split(',')]
    if not all(re.fullmatch(r'[1-9][0-9]{0,18}', part) for part in parts):
        raise HTTPException(503, 'Protected Save rollout scope is not configured')
    return type(uid) is int and str(uid) in parts

def _exchange(url, route, params, sid=None):
    origin=urlparse(url)
    if (origin.scheme != 'https' and
        not (origin.scheme == 'http' and origin.hostname in ('127.0.0.1','::1','localhost'))):
        raise HTTPException(503, 'Secure Odoo connection required')
    try:
        with requests.Session() as client:
            client.trust_env=False
            response=client.post(url.rstrip('/')+route,
                json={'jsonrpc':'2.0','method':'call','id':1,'params':params},
                cookies={'session_id': sid} if sid else None,
                timeout=(3,20), allow_redirects=False)
            if response.status_code in (401,403):
                raise HTTPException(response.status_code,'Odoo session unavailable')
            if response.status_code != 200:
                raise HTTPException(503,'Odoo request outcome unavailable')
            body=response.json()
            if not isinstance(body,dict):
                raise HTTPException(503,'Unexpected Odoo response')
            if 'error' in body:
                detail=body['error']
                info=detail.get('data',{}) if isinstance(detail,dict) else {}
                name=info.get('name','') if isinstance(info,dict) else ''
                if name in ('odoo.exceptions.SessionExpiredException','odoo.http.SessionExpiredException'):
                    raise HTTPException(401,'Sign in again to save')
                if name in ('odoo.exceptions.AccessError','odoo.exceptions.AccessDenied'):
                    raise HTTPException(403,'Odoo denied permission to save')
                raise HTTPException(503,'Odoo request outcome unavailable')
            return body.get('result'), response.cookies.get('session_id')
    except (requests.RequestException, ValueError) as exc:
        raise HTTPException(503,'Odoo request outcome unavailable') from exc

def bind(url, db, username, password, uid):
    result, sid=_exchange(url,'/web/session/authenticate',
                          {'db':db,'login':username,'password':password})
    if not isinstance(result,dict) or type(uid) is not int or result.get('uid') != uid or not isinstance(sid,str) or not _ID.fullmatch(sid):
        raise HTTPException(401,'Could not establish the signed-in Odoo session')
    reference=token_urlsafe(32)
    PgSaveSessionStore().bind(reference,uid,sid,_TTL)
    return reference

def _reauth_required():
    return HTTPException(428, {'code': 'SAVE_REAUTH_REQUIRED', 'message': 'Sign in again to save. Your draft stays open.'})


def save(url, actor, session_id, path, content):
    ref=actor.get('human_save_ref')
    uid=actor.get('uid')
    if not isinstance(ref,str) or not _ID.fullmatch(ref) or type(uid) is not int:
        raise _reauth_required()
    store=PgSaveSessionStore()
    sid=store.find(ref,uid)
    if not sid or not _ID.fullmatch(sid):
        raise _reauth_required()
    model='nexora.workspace_file_service'
    method='save_file_as_signed_in_user'
    try:
        result, _=_exchange(url,'/web/dataset/call_kw/'+model+'/'+method,
            {'model':model,'method':method,'args':[[session_id],path,content,uid],'kwargs':{}},sid)
    except HTTPException as exc:
        if exc.status_code==401:
            store.revoke(ref,uid)
            raise _reauth_required() from exc
        raise
    if not isinstance(result,dict) or result.get('status')!='success':
        raise HTTPException(409,'Odoo did not confirm this file save')
    return {'status':'success'}



def revoke(actor):
    ref=actor.get('human_save_ref')
    uid=actor.get('uid')
    if isinstance(ref,str) and _ID.fullmatch(ref) and type(uid) is int:
        PgSaveSessionStore().revoke(ref,uid)
