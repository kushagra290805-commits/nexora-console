import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { apiClient } from '../api/client';
import { useAuthStore } from '../stores/authStore';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

interface Consultation {
  id: number; intake_receipt: string; create_date: string; project_id: false | [number,string];
  intake_contact_name: string; intake_email: string; intake_organization: string;
  intake_category: string; intake_timeline: string; intake_description: string;
  intake_consent_at: string; intake_consent_text: string; intake_review_status: string;
  intake_contact_status: string; intake_review_notes: string;
  validated_requirements?: Requirements & {validation_state:string;validated_at:string};
}
interface Requirements {business_name:string;industry:string;required_pages:string;required_features:string;company_description:string}
const errorMessage = (error: unknown) => isAxiosError(error) && typeof error.response?.data?.detail === 'string'
  ? error.response.data.detail : 'The operation could not be confirmed. Refresh and retry.';

function ConsultationDetail({ data }: { data: Consultation }) {
  const cache = useQueryClient();
  const [reviewStatus, setReviewStatus] = useState(data.intake_review_status);
  const [contactStatus, setContactStatus] = useState(data.intake_contact_status);
  const [notes, setNotes] = useState(data.intake_review_notes || '');
  const [requirements, setRequirements] = useState<Requirements>({business_name:data.intake_organization || '',industry:'',required_pages:'',required_features:'',company_description:data.intake_description});
  const invalidate = () => {
    void cache.invalidateQueries({queryKey:['consultations']});
    void cache.invalidateQueries({queryKey:['projects']});
  };
  const review = useMutation({mutationFn:() => apiClient.patch(`/consultations/${data.id}`,{review_status:reviewStatus,contact_status:contactStatus,notes}),onSuccess:invalidate});
  const convert = useMutation({mutationFn:() => apiClient.post(`/consultations/${data.id}/convert`,requirements),onSuccess:()=>{setReviewStatus('converted');invalidate();}});
  const busy=review.isPending || convert.isPending;
  const converted=!!data.project_id;
  const changeRequirement=(key:keyof Requirements,value:string) => setRequirements(previous=>({...previous,[key]:value}));
  return <Card style={{padding:'1.5rem'}}>
    <h2>Consultation #{data.id}</h2>
    <p>Receipt: {data.intake_receipt}</p>
    <p>{data.intake_contact_name} · {data.intake_email}</p>
    <p>{data.intake_organization || 'Organization not supplied'} · {data.intake_category} · {data.intake_timeline}</p>
    <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{data.intake_description}</p>
    <p>Contact consent recorded {data.intake_consent_at} UTC: {data.intake_consent_text}</p>
    <p role="status">Review: {data.intake_review_status} · Contact: {data.intake_contact_status}</p>
    <p>Contact status records work performed separately. These controls send no messages.</p>
    {(review.isError || convert.isError) && <p role="alert">{errorMessage(review.error || convert.error)}</p>}
    {review.isSuccess && <p role="status">Review saved.</p>}
    {converted && <><p><Link to={`/projects/${data.project_id && data.project_id[0]}`}>Open converted project</Link>. Generation remains a separate manual action.</p>
      {data.validated_requirements && <section aria-label="Validated requirements"><h3>Validated requirements</h3>
        <p>{data.validated_requirements.validation_state} · {data.validated_requirements.validated_at} UTC</p>
        <p>{data.validated_requirements.business_name} · {data.validated_requirements.industry}</p>
        <p>Pages: {data.validated_requirements.required_pages}</p><p>Features: {data.validated_requirements.required_features}</p>
      </section>}</>}
      <form onSubmit={(e:FormEvent) => {e.preventDefault();review.mutate();}}>
        <fieldset disabled={busy} style={{border:0,padding:0}}>
          <label className="nx-form-label" htmlFor="intake-review-status">Review status</label>
          <select id="intake-review-status" className="nx-input" value={reviewStatus} disabled={converted} onChange={e=>setReviewStatus(e.target.value)}>
            <option value="new">New</option><option value="reviewed">Reviewed</option><option value="closed">Closed</option>
            {converted && <option value="converted">Converted</option>}
          </select>
          <label className="nx-form-label" htmlFor="intake-contact-status">Contact status</label>
          <select id="intake-contact-status" className="nx-input" value={contactStatus} onChange={e=>setContactStatus(e.target.value)}>
            <option value="not_contacted">Not contacted</option><option value="contact_needed">Contact needed</option><option value="contacted">Contact recorded manually</option>
          </select>
          <label className="nx-form-label" htmlFor="intake-notes">Administrator review notes</label>
          <textarea id="intake-notes" className="nx-input" value={notes} maxLength={2000} onChange={e=>setNotes(e.target.value)} />
          <Button type="submit">{review.isPending ? 'Saving…' : 'Save review'}</Button>
        </fieldset>
      </form>
      {!converted && <>
      <h3>Validate requirements and convert</h3>
      <p>Review and complete these requirements before explicitly creating a project and assignment.</p>
      <form onSubmit={(e:FormEvent) => {e.preventDefault();convert.mutate();}}>
        <fieldset disabled={busy || data.intake_review_status !== 'reviewed'} style={{border:0,padding:0}}>
          {([['business_name','Business name',160,2],['industry','Industry',160,2],['required_pages','Required pages',1000,2],['required_features','Required features',4000,5],['company_description','Company description',4000,0]] as const).map(([key,label,max,min]) => <div key={key}>
            <label className="nx-form-label" htmlFor={`validated-${key}`}>{label}</label>
            <textarea id={`validated-${key}`} className="nx-input" required={min>0} minLength={min} maxLength={max} value={requirements[key]} onChange={e=>changeRequirement(key,e.target.value)} />
          </div>)}
          <Button type="submit">{convert.isPending ? 'Converting…' : 'Validate requirements and create project'}</Button>
        </fieldset>
      </form>
      </>}
  </Card>;
}

export default function Consultations() {
  const admin=useAuthStore(s=>['admin','super_admin'].includes(s.user?.role || ''));
  const {id}=useParams();
  const list=useQuery({queryKey:['consultations','inbox'],queryFn:async()=>(await apiClient.get<{data:Consultation[]}>('/consultations')).data.data,enabled:admin});
  const detail=useQuery({queryKey:['consultations',id],queryFn:async()=>(await apiClient.get<Consultation>(`/consultations/${id}`)).data,enabled:admin && !!id && /^\d+$/.test(id)});
  if (!admin) return <p role="alert">Agency administrator access required.</p>;
  return <div style={{padding:'1.5rem',maxWidth:1400,margin:'0 auto'}}>
    <h1>Consultation inbox</h1><p>Agency requests awaiting administrator review. Submission and conversion do not start generation.</p>
    {(list.isError || detail.isError) && <p role="alert">Could not load consultations. Refresh and retry.</p>}
    {(list.isLoading || (!!id && detail.isLoading)) && <p role="status">Loading consultations…</p>}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,320px),1fr))',gap:'1.5rem',alignItems:'start'}}>
      <Card style={{padding:'1.5rem'}}><h2>Recent requests</h2>
        <nav aria-label="Consultation requests"><ul>{list.data?.map(item=><li key={item.id} style={{marginBottom:'1rem'}}>
          <Link to={`/consultations/${item.id}`}>{item.intake_organization || item.intake_contact_name} — #{item.id}</Link>
          <div>{item.intake_review_status} · {item.create_date} UTC</div>
        </li>)}</ul></nav>
        {list.data?.length===0 && <p>No consultation requests yet.</p>}
      </Card>
      {detail.data ? <ConsultationDetail key={detail.data.id} data={detail.data} /> : <p>Select a request to review.</p>}
    </div>
  </div>;
}
