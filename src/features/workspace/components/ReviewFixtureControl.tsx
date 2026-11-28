import React, { useEffect, useRef, useState } from 'react';
import { apiClient } from '../../../api/client';

// A separate disposable-template control. Never presents a Monaco draft as reviewed.
export function ReviewFixtureControl({sessionId}: {sessionId:string}) {
  const [acceptedCopy, setAcceptedCopy] = useState<{home:string; details:string} | null>(null);
  const [head, setHead] = useState<number | null>(null);
  const [copy, setCopy] = useState({home:'Home',details:'Details'});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [refresh, setRefresh] = useState(0);
  const active = useRef(false);
  const route = '/sessions/'+encodeURIComponent(sessionId)+'/review-fixture';
  useEffect(() => {
    active.current = true;
    return () => { active.current=false; };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void apiClient.get(route,{signal:controller.signal}).then(({data})=>{
      if (!controller.signal.aborted && Number.isSafeInteger(data?.frontend_revision_id) && data.frontend_revision_id>=0) {
        setHead(data.frontend_revision_id);
      }
    }).catch(()=>{});
    return ()=>controller.abort();
  },[route,refresh]);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || head===null) return;
    setBusy(true);
    setMessage('');
    const snapshot={...copy};
    try {
      const {data}=await apiClient.post(route,{copy:snapshot,expected_head:head});
      if (!active.current) return;
      if (data?.status!=='review_pending' || !Number.isSafeInteger(data.frontend_revision_id) || data.frontend_revision_id<=0) {
        throw new Error('Review save unconfirmed');
      }
      setAcceptedCopy(snapshot);
      setHead(data.frontend_revision_id);
      setMessage('Revision '+data.frontend_revision_id+' saved. Review pending.');
    } catch {
      if (active.current) {
        setMessage('Review save unconfirmed. Your text is still here. Refresh the revision before trying again.');
        setHead(null);
      }
    } finally {
      if (active.current) setBusy(false);
    }
  };
  if (head===null && !message) return null;
  return <form onSubmit={save} aria-label="Disposable frontend review test">
    <p>Disposable review test. This does not save the open editor file.</p>
    <label>Home heading <input maxLength={120} required value={copy.home} onChange={e=>setCopy({...copy,home:e.target.value})} /></label>
    <label>Details heading <input maxLength={120} required value={copy.details} onChange={e=>setCopy({...copy,details:e.target.value})} /></label>
    <button type="submit" disabled={busy || head===null}>Save for test review</button>
    {head===null && <button type="button" onClick={()=>setRefresh(n=>n+1)}>Refresh revision</button>}
    <p role="status">{message}{acceptedCopy && (copy.home!==acceptedCopy.home || copy.details!==acceptedCopy.details) ? ' Newer edits are unsaved.' : ''}</p>
  </form>;
}
