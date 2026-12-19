import mongoose from 'mongoose';
import { Festival } from '../models/Festival.js';
import { Event } from '../models/Event.js';
import { User } from '../models/User.js';
import { Team, Entry, Invitation, Notice } from '../models/Registration.js';
import { AppError } from '../utils/errors.js';
import { computeEventState } from './eventPolicy.js';

mongoose.set('transactionAsyncLocalStorage', true);
const id = x => String(x._id || x);
const fail = (message, status=409) => { throw new AppError(message,status,'REGISTRATION_RULE'); };
const active = ['confirmed','waiting'];
const priority = {A:0,C:1,B:2};
const compare = (a,b) => priority[a.division]-priority[b.division] || a.order-b.order;
const codeOrder = (a,b) => a < b ? -1 : a > b ? 1 : 0;

// All registration mutations and clock/event changes share one database write lock.
// MongoDB retries transaction conflicts across independent Vercel instances.
export async function atomic(fn) {
  return mongoose.connection.transaction(async () => {
    const f = await Festival.findOneAndUpdate({key:'default'},{$inc:{registrationRevision:1}},{new:true});
    return fn(f);
  });
}
const requireFestival = f => { if (!f) fail('Festival is not configured.',400); return f; };
async function findEvent(code, f, open=true) {
  if(typeof code!=='string'||!/^[A-Z0-9]+$/.test(code)) fail('Invalid event code.',400);
  const ev = await Event.findOne({code,status:'published'});
  if (!ev) fail('Published event not found.',404);
  if (open && computeEventState(ev,requireFestival(f).clock)!=='Open') fail('Registration is not open.');
  return ev;
}
async function notify(recipients, action, source, time, reason='') {
  const isEntry = source.roster !== undefined;
  const isInvite = source.sender !== undefined;
  await Notice.insertMany([...new Set(recipients)].map(recipient=>({
    recipient, action, eventCode:source.eventCode, teamId:source.teamId,teamName:source.teamName,
    entryId:isEntry?id(source):undefined, invitationId:isInvite?id(source):undefined,time,reason
  })));
}
async function expireInvites(query, time) {
  const invites = await Invitation.find({...query,outcome:'pending'});
  for(const inv of invites) {
    inv.outcome='expired'; inv.resolvedAt=time; await inv.save();
    await notify([inv.recipient,inv.sender],'Invitation expired',inv,time);
  }
}
async function counts() {
  const map = new Map();
  for(const e of await Entry.find({status:'confirmed'})) for(const m of e.roster) map.set(m,(map.get(m)||0)+1);
  return map;
}
const blockers = (entry, used) => entry.roster.filter(m=>(used.get(m)||0)>=4);
async function occupancy(code) { return Entry.countDocuments({eventCode:code,status:'confirmed'}); }
async function settle(time) {
  const events = await Event.find({status:'published',openingTime:{$lte:time},closingTime:{$gt:time}});
  events.sort((a,b)=>a.closingTime-b.closingTime||codeOrder(a.code,b.code));
  const used = await counts();
  for(const ev of events) {
    let free = ev.capacity-await occupancy(ev.code);
    if(free<=0) continue;
    const waiting = (await Entry.find({eventCode:ev.code,status:'waiting'})).sort(compare);
    for(const e of waiting) {
      if(free<=0) break;
      if(blockers(e,used).length) continue;
      e.status='confirmed'; e.confirmedAt=time; await e.save();
      for(const m of e.roster) used.set(m,(used.get(m)||0)+1);
      free--;
      await notify(e.roster,'Promoted to confirmed',e,time);
    }
  }
}
export async function expireAt(previous,next) {
  const events = await Event.find({status:'published',closingTime:{$gt:previous,$lte:next}}).sort({closingTime:1,code:1});
  for(const ev of events) {
    const time=ev.closingTime;
    await expireInvites({eventCode:ev.code},time);
    for(const e of await Entry.find({eventCode:ev.code,status:'waiting'})) {
      e.status='expired'; e.resolvedAt=time; await e.save();
      if(e.teamId) await Team.updateOne({_id:e.teamId},{$set:{locked:false}});
      await notify(e.roster,'Waiting list expired',e,time);
    }
  }
}
const membership = (code,person)=>Team.findOne({eventCode:code,members:person});
async function getTeam(teamId) {
  if(!mongoose.isValidObjectId(teamId)) fail('Team not found.',404);
  const t=await Team.findById(teamId);
  if(!t) fail('Team not found.',404);
  return t;
}
function captain(t,user) { if(t.captain!==user.id) fail('Only the captain may do this.',403); }
function unlocked(t) { if(t.locked) fail('The team roster is locked by an active entry.'); }
export async function formTeam(user, code, name) {
  return atomic(async f=>{
    const event=await findEvent(code,f);
    if(event.format!=='Competition') fail('Teams are for competitions only.',400);
    if(typeof name!=='string'||!name.trim()||name.trim().length>100) fail('Enter a valid team name.',400);
    if(await membership(code,user.id)) fail('You already belong to a team for this competition.');
    const t=await Team.create({eventCode:code,name:name.trim(),captain:user.id,members:[user.id]});
    await expireInvites({eventCode:code,recipient:user.id},f.clock);
    return t;
  });
}
export async function teamAction(user, teamId, action, body) {
  return atomic(async f=>{
    const t=await getTeam(teamId); await findEvent(t.eventCode,f); unlocked(t);
    if(action==='invite') {
      captain(t,user);
      const email=typeof body.email==='string'?body.email.trim().toLowerCase():'';
      const recipient=await User.findOne({email,role:'participant'});
      if(!recipient) fail('Registered participant not found.',404);
      if(t.members.length>=5) fail('The team is full.');
      if(await membership(t.eventCode,id(recipient))) fail('Participant already belongs to a team for this competition.');
      if(await Invitation.exists({teamId:id(t),recipient:id(recipient),outcome:'pending'})) fail('Invitation already pending.');
      const inv=await Invitation.create({eventCode:t.eventCode,teamId:id(t),teamName:t.name,sender:user.id,recipient:id(recipient),time:f.clock,outcome:'pending'});
      await notify([inv.recipient],'Invitation received',inv,f.clock); return inv;
    }
    if(!t.members.includes(user.id)) fail('You are not a member of this team.',403);
    if(action==='transfer') {
      captain(t,user);
      if(body.memberId===user.id||!t.members.includes(body.memberId)) fail('Choose another accepted member.',400);
      t.captain=body.memberId;
    } else if(action==='leave') {
      if(t.captain===user.id) fail('Transfer captaincy before leaving.');
      t.members=t.members.filter(m=>m!==user.id);
    } else fail('Unknown action.',400);
    await t.save(); return t;
  });
}
export async function invitationAction(user, inviteId, action) {
  return atomic(async f=>{
    if(!mongoose.isValidObjectId(inviteId)) fail('Invitation not found.',404);
    const inv=await Invitation.findById(inviteId); if(!inv) fail('Invitation not found.',404);
    const t=await getTeam(inv.teamId); await findEvent(t.eventCode,f); unlocked(t);
    if(action==='revoke') captain(t,user);
    else if(inv.recipient!==user.id) fail('Only the recipient may respond.',403);
    if(inv.outcome!=='pending') fail('Invitation is no longer pending.');
    if(action==='accept') {
      if(t.members.length>=5) fail('The team is full.');
      if(await membership(t.eventCode,user.id)) fail('You already belong to a team for this competition.');
      t.members.push(user.id); await t.save(); inv.outcome='accepted';
    } else if(action==='decline') inv.outcome='declined';
    else if(action==='revoke') inv.outcome='revoked';
    else fail('Unknown action.',400);
    inv.resolvedAt=f.clock; await inv.save();
    await notify([action==='revoke'?inv.recipient:t.captain], 'Invitation '+inv.outcome,inv,f.clock);
    if(action==='accept') await expireInvites({eventCode:t.eventCode,recipient:user.id,_id:{$ne:inv._id}},f.clock);
    return inv;
  });
}
export async function enter(user,code) {
  return atomic(async f=>{
    const ev=await findEvent(code,f);
    let team=null, roster=[user.id];
    if(ev.format==='Competition') {
      team=await membership(code,user.id);
      if(!team) fail('Form or join a team first.');
      captain(team,user); unlocked(team);
      roster=[...team.members];
      if(roster.length<3||roster.length>5) fail('A competition team needs 3 to 5 accepted members.');
    }
    if(await Entry.exists({eventCode:code,status:{$in:active},roster:{$in:roster}})) fail('An active entry already exists.');
    await settle(f.clock);
    const free=ev.capacity-await occupancy(code);
    if(free>0 && blockers({roster},await counts()).length) fail('A member has reached the 4-confirmation allowance.');
    const users=await User.find({_id:{$in:roster},role:'participant'});
    if(users.length!==roster.length) fail('All members must be registered participants.');
    const e=await Entry.create({eventCode:code, teamId:team?id(team):undefined,teamName:team?.name,
      captain:user.id,roster,rosterNames:roster.map(m=>users.find(u=>id(u)===m).name),
      division:user.doc.academicDivision,order:f.registrationRevision,
      submittedAt:f.clock,confirmedAt:free>0?f.clock:undefined,status:free>0?'confirmed':'waiting'});
    if(team) { team.locked=true; await team.save(); await expireInvites({teamId:id(team)},f.clock); }
    await notify(roster,e.status==='confirmed'?'Entry confirmed':'Placed on waiting list',e,f.clock);
    return e;
  });
}
export async function withdraw(user, entryId, reason) {
  return atomic(async f=>{
    if(!mongoose.isValidObjectId(entryId)) fail('Entry not found.',404);
    const e=await Entry.findById(entryId); if(!e) fail('Entry not found.',404);
    const ev=await findEvent(e.eventCode,f,false);
    const owner=user.role==='organizer'&&id(ev.organizer)===user.id;
    if(!owner && !(user.role==='participant'&&e.captain===user.id)) fail('You cannot withdraw this entry.',403);
    if(!active.includes(e.status)) return e;
    if(computeEventState(ev,f.clock)!=='Open') fail('Registration is closed.');
    if(owner&&(typeof reason!=='string'||!reason.trim())) fail('A withdrawal reason is required.',400);
    e.status='withdrawn'; e.resolvedAt=f.clock; e.reason=owner?reason.trim():''; await e.save();
    if(e.teamId) await Team.updateOne({_id:e.teamId},{$set:{locked:false}});
    await notify(e.roster,'Entry withdrawn',e,f.clock,e.reason);
    await settle(f.clock); return e;
  });
}
export async function overview(user) {
  const entries=await Entry.find({roster:user.id}).sort({order:-1}).lean();
  const teams=await Team.find({members:user.id}).lean();
  const invites=await Invitation.find({$or:[{recipient:user.id},{sender:user.id},{teamId:{$in:teams.filter(t=>t.captain===user.id).map(id)}}]}).sort({time:-1,_id:-1}).lean();
  const teamInvites=await Invitation.find({teamId:{$in:teams.map(id)},outcome:'pending'}).lean();
  const people=[...new Set([...teams.flatMap(t=>t.members),...invites.flatMap(i=>[i.sender,i.recipient]),...teamInvites.flatMap(i=>[i.sender,i.recipient])])];
  const users=await User.find({_id:{$in:people}},'name email').lean();
  const names=Object.fromEntries(users.map(u=>[id(u),{name:u.name,email:u.email}]));
  const notices=await Notice.find({recipient:user.id}).sort({time:-1,_id:-1}).lean();
  const confirmed=entries.filter(e=>e.status==='confirmed').length;
  const f=await Festival.findOne({key:'default'});
  const openCodes=f?(await Event.find({status:'published',openingTime:{$lte:f.clock},closingTime:{$gt:f.clock}},'code')).map(e=>e.code):[];
  return {entries,teams,invites,teamInvites,notices,names,confirmed,remaining:4-confirmed,openCodes,unread:notices.filter(n=>!n.read).length};
}
export async function eventMetrics(events,user) {
  const codes=events.map(e=>e.code);
  const entries=await Entry.find({eventCode:{$in:codes}}).sort({order:-1}).lean();
  return events.map(ev=>{
    const all=entries.filter(e=>e.eventCode===ev.code);
    const occupied=all.filter(e=>e.status==='confirmed').length;
    return {...ev,occupied,vacancies:ev.capacity-occupied,queueSize:all.filter(e=>e.status==='waiting').length,
      ...(user?.role==='participant'?{myEntry:all.find(e=>e.roster.includes(user.id)&&active.includes(e.status))||all.find(e=>e.roster.includes(user.id))||null}:{})};
  });
}
export async function inspect(user,code) {
  const event=await Event.findOne({code,organizer:user.id}); if(!event) fail('You may inspect only your own events.',403);
  const entries=await Entry.find({eventCode:code}).lean();
  const used=await counts();
  entries.sort((a,b)=>a.status==='waiting'&&b.status==='waiting'?compare(a,b):a.status==='waiting'?-1:b.status==='waiting'?1:a.order-b.order);
  const [metrics]=await eventMetrics([{code,capacity:event.capacity}]);
  const f=await Festival.findOne({key:'default'});
  return {...metrics,title:event.title,state:computeEventState(event,f.clock),
    entries:entries.map(e=>({...e,blockingMembers:e.status==='waiting'?blockers(e,used).map(m=>({id:m,name:e.rosterNames[e.roster.indexOf(m)]})):[]}))};
}
export async function markRead(user,noticeId) {
  if(!mongoose.isValidObjectId(noticeId)) fail('Notice not found.',404);
  const n=await Notice.findOneAndUpdate({_id:noticeId,recipient:user.id},{$set:{read:true}},{new:true});
  if(!n) fail('Notice not found.',404); return n;
}
