"""Safe projection of existing runtime-event progress observations."""
import json

REVIEW_REASONS = {'accepted','rejected_actionable','rejected_no_instruction','observable_requirements_failed',
                 'invalid_contract','evaluation_exception','budget_exhausted','prepare_rejected','review_unavailable','pipeline_validation_failed'}

def review_result(message):
    try:
        value = json.loads(message).get('review_result', {})
        if value.get('reason') not in REVIEW_REASONS or value.get('decision') not in ('accepted','rejected','failed'):
            return None
        result = {key:value.get(key) for key in ('decision','reason','contract_valid','instruction_available','simulated')}
        result['attempt'] = min(max(int(value.get('attempt',0)),0),4)
        result['findings_count'] = min(max(int(value.get('findings_count',0)),0),100)
        result['artifact_review_state'] = value.get('artifact_review_state') if value.get('artifact_review_state') in ('reviewed_accepted','reviewed_rejected','unevaluated') else None
        identity=value.get('artifact_identity','')
        import re
        result['artifact_identity']=identity if isinstance(identity,str) and re.fullmatch('[a-f0-9]{64}',identity) else None
        result['reviewed_attempt']=min(max(int(value.get('reviewed_attempt',0)),0),3)
        result['findings_truncated']=value.get('findings_truncated') is True
        result['findings_source']=value.get('findings_source') if value.get('findings_source') in ('supervisor','deterministic_validation','unavailable') else None
        if result['reason']=='budget_exhausted' and result['attempt']==4 and result['artifact_review_state'] is None:
            # The retained legacy scheduler materialized execution four after
            # its three evaluations. This marker proves missing evaluation,
            # not the contents of any missing historical findings.
            result.update(artifact_review_state='unevaluated',reviewed_attempt=0,
                          historical_budget_marker=True,last_reviewed_attempt=3)
        # Odoo persists controlled diagnostic vocabulary only. Re-project exact
        # keys with bounded targets; never pass additional model output fields.
        result['findings']=[]
        for finding in (value.get('findings') or [])[:20]:
            if not isinstance(finding,dict):continue
            code=finding.get('requirement_code','');page=finding.get('page','');section=finding.get('section','')
            correction=finding.get('correction','');observed=finding.get('observed_result')
            if not all(isinstance(t,str) for t in (code,page,section,correction)):continue
            if not re.fullmatch('[a-z_]{1,64}',code) or not re.fullmatch('/[a-zA-Z0-9/_-]{0,79}|',page) or len(section)>32 or len(correction)>240:continue
            if observed not in ('passed','failed','missing','mismatched','unverified'):continue
            if re.search(r'@|https?://|Bearer |(?:token|password|secret)\s*[:=]|\b\d{7,}\b',correction,re.I):continue
            result['findings'].append({'requirement_code':code,'page':page,'section':section,'correction':correction,'observed_result':observed})
        if result['decision']=='accepted' and (result['contract_valid'] is not True or result['reason']!='accepted'):
            return None
        return result
    except (ValueError,TypeError,AttributeError):
        return None

def session_review_projection(client, session_id):
    """Current version-local evidence; historical event recency grants nothing."""
    import re
    empty = {'review': None, 'activeVersionId': None}
    try:
        evidence = client.call('nexora.builder_session', 'get_current_review_evidence', [[int(session_id)]])
        if not isinstance(evidence, dict) or evidence.get('session_id') != int(session_id):
            return empty
        version_id = evidence.get('version_id')
        if type(version_id) is not int or version_id <= 0:
            return empty
        result = {'review': None, 'activeVersionId': str(version_id)}
        snapshot = evidence.get('snapshot_hash')
        if evidence.get('snapshot_valid') is not True or not isinstance(snapshot, str) or not re.fullmatch('[a-f0-9]{64}', snapshot):
            return result
        message = evidence.get('review_message')
        if not isinstance(message, str) or len(message) > 8000:
            return result
        review = review_result(message)
        if not review or not review.get('artifact_identity'):
            return result
        # Corroborate the version-local association with its existing review
        # history. This is an exact sanitized match, never latest-event approval.
        records = client.search_read('nexora.runtime_event', [
            ['builder_session_id', '=', int(session_id)], ['runtime_type', '=', 'generation_review'],
            ['message', 'like', review['artifact_identity']]], ['message'], limit=20, order='id desc')
        if not any(review_result(row.get('message', '')) == review for row in records):
            return result
        if review['decision'] == 'accepted' and (
            evidence.get('approval_status') != 'approved' or review['artifact_review_state'] != 'reviewed_accepted' or
            review['reviewed_attempt'] < 1 or review.get('instruction_available') is not False or
            review['findings_truncated'] or review['findings_count'] != len(review['findings']) or
            any(item['observed_result'] != 'passed' for item in review['findings'])
        ):
            return result
        result['review'] = {**review, 'applies_to_current_artifact': True,
                            'canonical_version_id': str(version_id), 'canonical_snapshot_hash': snapshot}
        return result
    except Exception:
        # Missing/older owner, unavailable read or malformed evidence is unknown.
        return empty


def session_review(client, session_id):
    return session_review_projection(client, session_id)['review']


def event_observation(record):
    message = record.get('message') or ''
    if record.get('runtime_type') == 'generation_review':
        review = review_result(message)
        if review:
            return ('SIMULATED — ' if review.get('simulated') else '') + 'Supervisor review: ' + review['reason'], {'review_result':review,'simulated':review.get('simulated')}
    if record.get('runtime_type') != 'generation_progress' or len(message) > 8000:
        return message, None
    try:
        value = json.loads(message)
    except (ValueError, TypeError):
        return message, None
    if not isinstance(value, dict) or value.get('business_commit_confirmed') is not False:
        return message, None
    allowed = ('generation_id', 'correlation_id', 'stage', 'observation',
               'business_commit_confirmed', 'simulated')
    return str(value.get('message') or 'Progress observation'), {k: value.get(k) for k in allowed}
