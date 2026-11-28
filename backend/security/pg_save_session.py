"""Shared authority for the native Odoo Save session. Never stores passwords."""
from contextlib import contextmanager
from hashlib import sha256
import json
import os

from cryptography.fernet import Fernet, InvalidToken
from fastapi import HTTPException

class PgSaveSessionStore:
    def __init__(self):
        try:
            import psycopg2
            self._driver=psycopg2
            self._dsn=os.environ['NEXORA_SAVE_SESSION_DSN']
            self._encrypt=Fernet(os.environ['NEXORA_SAVE_SESSION_KEY'].encode('ascii'))
        except (ImportError, KeyError, ValueError, UnicodeError) as exc:
            raise HTTPException(503,'Shared Save session store is not configured') from exc

    @contextmanager
    def _cursor(self):
        conn=None
        try:
            conn=self._driver.connect(self._dsn,connect_timeout=3,options='-c statement_timeout=5000 -c lock_timeout=3000')
            with conn:
                with conn.cursor() as cur:
                    yield cur
        except self._driver.Error as exc:
            raise HTTPException(503,'Shared Save session store unavailable') from exc
        finally:
            if conn is not None:
                conn.close()

    @staticmethod
    def _hash(ref):
        return sha256(ref.encode('ascii')).digest()

    def bind(self,ref,uid,sid,ttl):
        sealed=self._encrypt.encrypt(json.dumps([ref,uid,sid],separators=(',',':')).encode('utf-8'))
        with self._cursor() as c:
            c.execute("""INSERT INTO nexora_console_auth.save_session
                         (ref_hash,actor_uid,sealed_cookie,expires_at)
                         VALUES (%s,%s,%s,clock_timestamp()+%s*interval '1 second')""",
                      (self._hash(ref),uid,sealed,ttl))

    def find(self,ref,uid):
        with self._cursor() as c:
            c.execute("""SELECT sealed_cookie FROM nexora_console_auth.save_session
                         WHERE ref_hash=%s AND actor_uid=%s AND expires_at > clock_timestamp()""",
                      (self._hash(ref),uid))
            row=c.fetchone()
        if row is None:
            return None
        try:
            saved_ref,saved_uid,sid=json.loads(self._encrypt.decrypt(bytes(row[0])))
            if saved_ref!=ref or saved_uid!=uid or not isinstance(sid,str):
                raise ValueError('Binding mismatch')
            return sid
        except (InvalidToken, ValueError, TypeError) as exc:
            raise HTTPException(503,'Shared Save session binding could not be verified') from exc

    def revoke(self,ref,uid):
        with self._cursor() as c:
            c.execute('DELETE FROM nexora_console_auth.save_session WHERE ref_hash=%s AND actor_uid=%s',
                      (self._hash(ref),uid))

