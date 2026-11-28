"""Anonymous agency intake and administrator review; never client-token routes."""
import hashlib
import hmac
import json
import threading
import time
from collections import OrderedDict
from typing import Literal
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, StrictBool, field_validator
from starlette.concurrency import run_in_threadpool
from adapters.odoo_client import get_odoo_client
from config.settings import settings
from security.auth import require_agency_admin

public_consultations=APIRouter()
admin_consultations=APIRouter(dependencies=[Depends(require_agency_admin)])
MODEL='nexora.project_request'
FIELDS=['id','name','create_date','project_id','requirements_id','intake_receipt','intake_contact_name',
 'intake_email','intake_organization','intake_category','intake_timeline','intake_description',
 'intake_consent_at','intake_consent_text','intake_review_status','intake_contact_status','intake_review_notes']

class ConsultationInput(BaseModel):
    model_config=ConfigDict(extra='forbid',str_strip_whitespace=True)
    submission_key: UUID
    name: str=Field(min_length=2,max_length=120)
    email: str=Field(min_length=3,max_length=254,pattern=r'^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$')
    organization: str=Field(default='',max_length=160)
    category: Literal['webapp','headless','design','portal']
    timeline: Literal['immediate','1-3months','3-6months','exploratory']
    description: str=Field(min_length=20,max_length=4000)
    consent: StrictBool
    website: str=Field(default='',max_length=0)
    @field_validator('consent')
    @classmethod
    def contact_consent(cls,value):
        if value is not True:raise ValueError('Contact consent is required')
        return value

class ConsultationReview(BaseModel):
    model_config=ConfigDict(extra='forbid',str_strip_whitespace=True)
    review_status: Literal['new','reviewed','closed','converted']
    contact_status: Literal['not_contacted','contact_needed','contacted']
    notes: str=Field(default='',max_length=2000)

class ConsultationConversion(BaseModel):
    model_config=ConfigDict(extra='forbid',str_strip_whitespace=True)
    business_name: str=Field(min_length=2,max_length=160)
    industry: str=Field(min_length=2,max_length=160)
    required_pages: str=Field(min_length=2,max_length=1000)
    required_features: str=Field(min_length=5,max_length=4000)
    company_description: str=Field(default='',max_length=4000)

# Bounded admission control for invalid/repeated traffic. Durable quotas for
# accepted submissions are enforced by the existing Odoo request owner.
class IntakeAdmission:
    def __init__(self):self.entries=OrderedDict();self.lock=threading.Lock()
    def admit(self,key):
        now=time.monotonic()
        with self.lock:
            started,count=self.entries.pop(key,(now,0))
            if now-started>=60:started,count=now,0
            self.entries[key]=(started,count+1)
            while len(self.entries)>4096:self.entries.popitem(last=False)
            if count>=20:raise HTTPException(status_code=429,detail='Please wait before retrying.',headers={'Retry-After':'60'})
admission=IntakeAdmission()

@public_consultations.post('/consultations',status_code=201)
async def submit_consultation(request: Request):
    if request.headers.get('origin','').rstrip('/') not in settings.PUBLIC_WEBSITE_ORIGINS:
        raise HTTPException(status_code=403,detail='Consultation origin is not allowed.')
    peer=request.client.host if request.client else 'unknown'
    fingerprint=hmac.new(settings.JWT_SECRET.encode(),peer.encode(),hashlib.sha256).hexdigest()
    admission.admit(fingerprint)
    if request.headers.get('content-type','').split(';')[0]!='application/json':
        raise HTTPException(status_code=415,detail='JSON submission required.')
    body=bytearray()
    async for chunk in request.stream():
        body.extend(chunk)
        if len(body)>16384:raise HTTPException(status_code=413,detail='Submission is too large.')
    try:data=ConsultationInput.model_validate(json.loads(body))
    except (ValueError,TypeError):
        raise HTTPException(status_code=422,detail='Complete the bounded fields and required contact consent.') from None
    try:
        result=await run_in_threadpool(lambda:get_odoo_client().call(MODEL,'submit_consultation',[data.model_dump(mode='json'),fingerprint]))
    except Exception:
        raise HTTPException(status_code=503,detail='Submission could not be confirmed. Please retry using this form.') from None
    errors={'invalid_submission':422,'idempotency_conflict':409,'rate_limited':429}
    if result.get('error'):
        raise HTTPException(status_code=errors.get(result['error'],503),detail={
            'idempotency_conflict':'This retry differs from the original submission. Start a new request.',
            'rate_limited':'Please wait before sending another request.'}.get(result['error'],'Submission could not be confirmed.'))
    if not result.get('receipt'):raise HTTPException(status_code=503,detail='Submission could not be confirmed.')
    # The existing Odoo RPC returns only after its transaction commits.
    return {'receipt':result['receipt'],'duplicate':bool(result.get('duplicate')),'status':'received'}

def _intake(intake_id):
    rows=get_odoo_client().search_read(MODEL,[['id','=',intake_id],['is_agency_intake','=',True]],FIELDS,limit=1)
    if not rows:raise HTTPException(status_code=404,detail='Consultation not found.')
    result=rows[0]
    if result.get('requirements_id'):
        req=get_odoo_client().read('nexora.project_requirements',[result['requirements_id'][0]],
            ['business_name','industry','required_pages','required_features','company_description','validation_state','validated_at'])
        result['validated_requirements']=req[0] if req else None
    return result

@admin_consultations.get('/consultations')
def list_consultations():
    return {'data':get_odoo_client().search_read(MODEL,[['is_agency_intake','=',True]],FIELDS,limit=100,order='id desc')}

@admin_consultations.get('/consultations/{intake_id}')
def get_consultation(intake_id:int):return _intake(intake_id)

@admin_consultations.patch('/consultations/{intake_id}')
def review_consultation(intake_id:int,data:ConsultationReview,user:dict=Depends(require_agency_admin)):
    _intake(intake_id)
    try:get_odoo_client().call(MODEL,'review_consultation',[[intake_id],data.model_dump(),user['uid']])
    except Exception:raise HTTPException(status_code=422,detail='Review could not be saved. Refresh the consultation and retry.') from None
    return _intake(intake_id)

@admin_consultations.post('/consultations/{intake_id}/convert')
def convert_consultation(intake_id:int,data:ConsultationConversion,user:dict=Depends(require_agency_admin)):
    _intake(intake_id)
    try:result=get_odoo_client().call(MODEL,'convert_consultation',[[intake_id],data.model_dump(),user['uid']])
    except Exception:raise HTTPException(status_code=422,detail='Review the consultation and complete valid requirements before conversion.') from None
    if result.get('error')=='conversion_conflict':
        raise HTTPException(status_code=409,detail='This consultation was already converted with different requirements. The existing project was preserved.')
    return result
