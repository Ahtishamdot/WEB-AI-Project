import {useCallback,useEffect,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {apiRequest} from '../api/client.js';
import {useAuth} from '../context/AuthContext.jsx';
import {useFestival} from '../context/FestivalContext.jsx';
import {ClockBadge} from '../components/ClockBadge.jsx';

const r='/registration';
const date=value=>value?new Date(value).toLocaleString('en-GB',{timeZone:'Asia/Karachi',dateStyle:'medium',timeStyle:'short'})+' PKT':'—';
const label=s=>s?s[0].toUpperCase()+s.slice(1):'Not entered';
function useData(path) {
  const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const load=useCallback(async()=>{try{setData(await apiRequest(path));}catch(e){setError(e.message);}},[path]);
  useEffect(()=>{setData(null);setError('');load();},[load]);
  const act=async(path,body={})=>{setBusy(true);setError('');try{await apiRequest(r+path,{method:'POST',body});await load();return true;}catch(e){setError(e.message);return false;}finally{setBusy(false);}};
  return {data,error,busy,act,load};
}
function ErrorMsg({error}){return error?<p className="alert alert-error" role="alert">{error}</p>:null;}
function Action({children,onClick,busy,danger=false}){return <button type="button" disabled={busy} className={'btn btn-sm '+(danger?'btn-danger':'btn-secondary')} onClick={onClick}>{children}</button>}
function History({entries,user,act,busy,openCodes}) {
  return entries.length?<div className="entry-list">{entries.map(e=><article className="registration-row" key={e._id}>
    <div className="actions-row"><Link className="code-chip" to={'/events/'+e.eventCode}>{e.eventCode}</Link><strong>{e.teamName||'Individual entry'}</strong><span className={'registration-status status-'+e.status}>{label(e.status)}</span></div>
    <p>Entry ID: <small>{e._id}</small></p><p>Roster: {e.rosterNames.join(', ')} · Captain / entrant: {e.rosterNames[e.roster.indexOf(e.captain)]}</p>
    <p>Submitted: {date(e.submittedAt)} · Confirmed: {date(e.confirmedAt)}</p>
    {e.reason&&<p>Withdrawal reason: {e.reason}</p>}
    {openCodes.includes(e.eventCode)&&['confirmed','waiting'].includes(e.status)&&e.captain===user.id&&<Action danger busy={busy} onClick={()=>act('/entries/'+e._id+'/withdraw')}>Withdraw entry</Action>}
  </article>)}</div>:<p className="empty-state">No entries yet.</p>;
}
function TeamCard({team,data,user,act,busy,open}) {
  const [email,setEmail]=useState(''), [successor,setSuccessor]=useState('');
  const owner=team.captain===user.id;
  const editable=open&&!team.locked;
  const name=id=>data.names[id]?.name||id;
  const active=data.entries.find(e=>e.teamId===team._id&&['confirmed','waiting'].includes(e.status))||data.entries.find(e=>e.teamId===team._id);
  return <article className="registration-row">
    <div className="actions-row"><Link className="code-chip" to={'/events/'+team.eventCode}>{team.eventCode}</Link><h3>{team.name}</h3><span className="registration-status">{team.locked?'Roster locked':'Roster unlocked'}</span><span>{label(active?.status)}</span></div>
    <p>Captain: <strong>{name(team.captain)}</strong> · Accepted members: {team.members.length}/5</p>
    <ul className="roster-list">{team.members.map(m=><li key={m}>{name(m)} {m===team.captain?' (Captain)':''} <small>{data.names[m]?.email}</small></li>)}</ul>
    <h4>Outstanding invitations</h4>
    {data.teamInvites.filter(i=>i.teamId===team._id).map(i=><div className="actions-row" key={i._id}><span>{data.names[i.recipient]?.email||i.recipient}</span>{owner&&editable&&<Action busy={busy} onClick={()=>act('/invitations/'+i._id+'/revoke')}>Revoke</Action>}</div>)}
    {!data.teamInvites.some(i=>i.teamId===team._id)&&<p>None</p>}
    {editable&&owner&&<><form className="registration-form" onSubmit={async e=>{e.preventDefault();if(await act('/teams/'+team._id+'/invite',{email}))setEmail('');}}><label>Invite participant by email<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="participant@example.com"/></label><button className="btn btn-primary" disabled={busy||team.members.length>=5}>Send invitation</button></form>
      {team.members.length>1&&<form className="registration-form" onSubmit={e=>{e.preventDefault();act('/teams/'+team._id+'/transfer',{memberId:successor});}}><label>Transfer captaincy<select required value={successor} onChange={e=>setSuccessor(e.target.value)}><option value="">Select member</option>{team.members.filter(m=>m!==user.id).map(m=><option value={m} key={m}>{name(m)}</option>)}</select></label><button className="btn btn-secondary" disabled={busy}>Transfer captaincy</button></form>}
      <Action busy={busy||team.members.length<3} onClick={()=>act('/events/'+team.eventCode+'/enter')}>Submit team entry</Action>
    </>}
    {editable&&!owner&&<Action danger busy={busy} onClick={()=>act('/teams/'+team._id+'/leave')}>Leave team</Action>}
  </article>;
}
export function ParticipantRegistrationPage() {
  const {section}=useParams(); const {user}=useAuth(); const {festival}=useFestival();
  const {data,error,busy,act}=useData(r+'/me');
  const openCodes=data?.openCodes||[];
  return <div><div className="page-header"><h1>{section==='teams'?'My Teams & Invitations':section==='notices'?'Notices':'My Entries'}</h1><ClockBadge festival={festival}/></div>
    <div className="registration-nav"><Link className="btn btn-secondary" to="/participant">Dashboard</Link><Link className="btn btn-secondary" to="/participant/entries">My Entries</Link><Link className="btn btn-secondary" to="/participant/teams">My Teams & Invitations</Link><Link className="btn btn-secondary" to="/participant/notices">Notices {data?'('+data.unread+')':''}</Link></div>
    <ErrorMsg error={error}/>{!data?<p>Loading…</p>:<>
    <section className="card"><div className="grid-3"><div className="stat-tile"><span>Confirmed entries</span><strong>{data.confirmed}/4</strong></div><div className="stat-tile"><span>Remaining allowance</span><strong>{data.remaining}</strong></div><div className="stat-tile"><span>Waiting entries</span><strong>{data.entries.filter(e=>e.status==='waiting').length}</strong></div></div></section>
    {section==='teams'?<>
      <section className="card"><h2>My teams</h2>{data.teams.length?data.teams.map(t=><TeamCard key={t._id} team={t} data={data} user={user} act={act} busy={busy} open={openCodes.includes(t.eventCode)}/>):<p>No teams yet. <Link to="/events?format=Competition">Browse competitions</Link> to form a team.</p>}</section>
      <section className="card"><h2>Invitation history</h2>{!data.invites.length&&<p>No invitations.</p>}{data.invites.map(i=><article className="registration-row" key={i._id}><div className="actions-row"><Link className="code-chip" to={'/events/'+i.eventCode}>{i.eventCode}</Link><strong>{i.teamName}</strong><span className="registration-status">{label(i.outcome)}</span><span>{i.recipient===user.id?'Received':i.sender===user.id?'Sent':'Team invitation'}</span></div><p>From: {data.names[i.sender]?.email||i.sender} · To: {data.names[i.recipient]?.email||i.recipient}</p><p>{date(i.time)} {i.resolvedAt?' · Resolved '+date(i.resolvedAt):''}</p>
      {i.recipient===user.id&&i.outcome==='pending'&&openCodes.includes(i.eventCode)&&<div className="actions-row"><Action busy={busy} onClick={()=>act('/invitations/'+i._id+'/accept')}>Accept</Action><Action busy={busy} onClick={()=>act('/invitations/'+i._id+'/decline')}>Decline</Action></div>}</article>)}</section>
    </>:section==='notices'?<section className="card"><h2>Notices ({data.unread} unread)</h2>{!data.notices.length&&<p>No notices yet.</p>}{data.notices.map(n=><article className={'registration-row '+(!n.read?'unread-notice':'')} key={n._id}><div className="actions-row"><Link className="code-chip" to={'/events/'+n.eventCode}>{n.eventCode}</Link><strong>{n.action}</strong>{!n.read&&<span className="registration-status">Unread</span>}</div><p>{n.teamName||'Individual entry'} {n.entryId?' · Entry '+n.entryId:''} {n.invitationId?' · Invitation '+n.invitationId:''}</p><p>{date(n.time)}{n.reason?' · '+n.reason:''}</p>{!n.read&&<Action busy={busy} onClick={()=>act('/notices/'+n._id+'/read')}>Mark as read</Action>}</article>)}</section>:
    <section className="card"><h2>Entry history</h2><History entries={data.entries} user={user} act={act} busy={busy} openCodes={openCodes}/></section>}</>}
  </div>;
}
export function EventRegistration({event}) {
  const {user}=useAuth();
  const {data,error,busy,act}=useData(r+'/me');
  const [teamName,setTeamName]=useState('');
  const team=data?.teams.find(t=>t.eventCode===event.code);
  const entry=data?.entries.find(e=>e.eventCode===event.code&&['confirmed','waiting'].includes(e.status));
  // Refresh the event metrics after a successful mutation using server data.
  const [metrics,setMetrics]=useState(event);
  useEffect(()=>{setMetrics(event);},[event]);
  const mutate=async(path,body)=>{const result=await act(path,body);if(result){try{const fresh=await apiRequest('/events/'+event.code);setMetrics(fresh.event);}catch{}}return result;};
  return <div className="registration-panel"><h3>Registration</h3>
    <p>{metrics.vacancies} vacancies · {metrics.queueSize} waiting · {metrics.occupied}/{metrics.capacity} occupied</p>
    {data&&<p>Your status: <strong>{label(entry?.status||data.entries.find(e=>e.eventCode===event.code)?.status)}</strong> · {data.remaining} confirmations remaining</p>}
    <ErrorMsg error={error}/>
    {data&&event.state==='Open'&&!entry&&(event.format==='Workshop'?<button className="btn btn-primary" disabled={busy} onClick={()=>mutate('/events/'+event.code+'/enter')}>{metrics.vacancies?'Request place':'Join waiting list'}</button>:team?<Link className="btn btn-primary" to="/participant/teams">Manage team / Submit entry</Link>:<form className="registration-form" onSubmit={e=>{e.preventDefault();mutate('/teams',{eventCode:event.code,name:teamName});}}><label>Team name<input required maxLength={100} value={teamName} onChange={e=>setTeamName(e.target.value)}/></label><button className="btn btn-primary" disabled={busy}>Form team</button></form>)}
    {entry&&entry.captain===user.id&&event.state==='Open'&&<Action danger busy={busy} onClick={()=>mutate('/entries/'+entry._id+'/withdraw')}>Withdraw entry</Action>}
    <div className="actions-row"><Link to="/participant/entries">My entries</Link>{event.format==='Competition'&&<Link to="/participant/teams">My teams & invitations</Link>}</div>
  </div>;
}
export function OrganizerClaimsPage() {
  const {code}=useParams(); const {data,error,busy,act}=useData(r+'/events/'+encodeURIComponent(code)+'/claims');
  const [reasons,setReasons]=useState({});
  return <div><div className="page-header"><h1>Event claims · {code}</h1><Link className="btn btn-secondary" to="/organizer">Organizer dashboard</Link></div><ErrorMsg error={error}/>{data&&<><section className="card"><h2>{data.title}</h2><div className="grid-4">{[['Capacity',data.capacity],['Occupancy',data.occupied],['Vacancies',data.vacancies],['Queue size',data.queueSize]].map(([k,v])=><div className="stat-tile" key={k}><span>{k}</span><strong>{v}</strong></div>)}</div></section><section className="card"><h2>Ordered claims and entry history</h2>{!data.entries.length&&<p>No claims.</p>}{data.entries.map(e=><article className="registration-row" key={e._id}><div className="actions-row"><strong>{e.teamName||e.rosterNames[0]}</strong><span className="registration-status">{label(e.status)}</span><span>Division {e.division}</span></div><p>Entry ID: {e._id}</p><p>Roster: {e.rosterNames.join(', ')} · Captain / entrant: {e.rosterNames[e.roster.indexOf(e.captain)]}</p><p>Submitted: {date(e.submittedAt)} · Confirmed: {date(e.confirmedAt)}</p>{e.status==='waiting'&&<p>Blocking members: {e.blockingMembers.map(m=>m.name).join(', ')||'None'}</p>}{e.reason&&<p>Reason: {e.reason}</p>}{data.state==='Open'&&['waiting','confirmed'].includes(e.status)&&<form className="registration-form" onSubmit={ev=>{ev.preventDefault();act('/entries/'+e._id+'/withdraw',{reason:reasons[e._id]});}}><label>Withdrawal reason<input required value={reasons[e._id]||''} onChange={ev=>setReasons({...reasons,[e._id]:ev.target.value})}/></label><button disabled={busy} className="btn btn-danger">Withdraw entry</button></form>}</article>)}</section></>}</div>;
}
