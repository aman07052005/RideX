const crypto = require('node:crypto');
const MAX_SESSIONS = 500, TTL = 2 * 60 * 60 * 1000;
const sessions = new Map();
const terminal = r => ['completed','cancelled'].includes(r?.status);
function session(id, now=Date.now()) {
  for (const [key,s] of sessions) if (s.expires <= now) sessions.delete(key);
  if (typeof id === 'string' && sessions.has(id)) { const s=sessions.get(id); s.expires=now+TTL; return s; }
  if (sessions.size >= MAX_SESSIONS) throw Object.assign(new Error('Demo is busy. Try again later.'),{status:503});
  const s={id:crypto.randomBytes(32).toString('hex'),expires:now+TTL,ride:null,history:[],routes:new Map(),calls:0,window:now};
  sessions.set(s.id,s); return s;
}
function book(s,{from,to,vehicle,party,quote},now=new Date().toISOString()) {
  if(s.ride&&!terminal(s.ride)) throw Object.assign(new Error('Complete or cancel your current ride first.'),{status:409});
  if(!quote||!Number.isInteger(party)||party<1||party>vehicle.seats) throw Object.assign(new Error('Invalid ride selection.'),{status:400});
  s.ride={id:crypto.randomUUID(),from:from.name,to:to.name,fromId:from.id,toId:to.id,cityId:from.cityId,vehicle:vehicle.name,vehicleId:vehicle.id,party,distance:quote.distance,minutes:quote.minutes,base:quote.base,distanceCost:quote.distanceCost,timeCost:quote.timeCost,fare:quote.fare,source:quote.source,status:'requested',createdAt:now};
  return s.ride;
}
function act(s,id,expected,action,advance) {
  if(!s.ride||s.ride.id!==id||s.ride.status!==expected||terminal(s.ride)) throw Object.assign(new Error('Ride state changed. Refresh your trip.'),{status:409});
  const updated=advance(s.ride,action);
  if(updated===s.ride) throw Object.assign(new Error('Invalid ride action.'),{status:400});
  s.ride=updated;
  if(terminal(updated)) s.history=[updated,...s.history].slice(0,50);
  return updated;
}
function rate(s,id,rating){
  if(!Number.isInteger(rating)||rating<1||rating>5) throw Object.assign(new Error('Choose 1 to 5 stars.'),{status:400});
  const r=s.history.find(r=>r.id===id&&r.status==='completed');
  if(!r) throw Object.assign(new Error('Ride not found.'),{status:404});
  r.rating=rating; if(s.ride?.id===id)s.ride.rating=rating; return s.history;
}
module.exports={session,book,act,rate,terminal};
