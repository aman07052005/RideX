// Opt-in integration test against a dedicated local test database. Creates fictional accounts and one simulated trip.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {io} from 'socket.io-client';
const base=process.env.RIDEX_TEST_URL||'http://localhost:3004';
if(!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base))throw Error('Use a local test instance only.');
const suffix=randomUUID(),password=randomUUID();
async function api(path,token,body,expected=200){const r=await fetch(`${base}/api/workspace/${path}`,{headers:{...(token?{Authorization:`Bearer ${token}`}:{ }),...(body?{'Content-Type':'application/json'}:{})},...(body?{method:'POST',body:JSON.stringify(body)}:{})});const data=await r.json();assert.equal(r.status,expected,`${path}: ${JSON.stringify(data)}`);return data;}
const config=await api('config');assert.equal(config.signup,true);
const riderEmail=`rider-${suffix}@example.test`,driverEmail=`driver-${suffix}@example.test`;
const rider=await api('register',null,{name:'Test rider',email:riderEmail,password,role:'rider',cityId:'delhi'},201);
const driver=await api('register',null,{name:'Test driver',email:driverEmail,password,role:'driver',cityId:'delhi'},201);
const socket=io(base,{path:'/workspace-socket',auth:{token:driver.token},extraHeaders:{Origin:base},reconnection:false});
try{
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Socket connection timeout')),6000);socket.once('connect',()=>{clearTimeout(timer);resolve();});socket.once('connect_error',e=>{clearTimeout(timer);reject(e);});});
 const notified=new Promise(resolve=>socket.once('workspace:changed',resolve));
 const ride=await api('book',rider.token,{from:'cp',to:'gate',vehicle:'moto',party:1,road:false},201);
 let timer;try{await Promise.race([notified,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Driver socket event timeout')),6000);})]);}finally{clearTimeout(timer);}
 await api('book',rider.token,{from:'cp',to:'gate',vehicle:'moto',party:1,road:false},409);
 assert.ok((await api('state',driver.token)).available.some(r=>r._id===ride.id));
 await api('action',rider.token,{id:ride.id,action:'accept',expected:'requested'},409);
 await api('action',driver.token,{id:ride.id,action:'accept',expected:'requested'});
 for(const expected of ['assigned','arrived','ongoing'])await api('action',driver.token,{id:ride.id,action:'next',expected});
 await api('rate',rider.token,{id:ride.id,rating:5});
 const login=await api('login',null,{email:riderEmail,password});
 const state=await api('state',login.token);assert.equal(state.active,null);assert.equal(state.rides.find(r=>r._id===ride.id).rating,5);
 await api('state',null,undefined,401);console.log('PASS: authentication, MongoDB ride history, duplicate booking, role checks, Socket.IO notification, full ride lifecycle and rating.');
}finally{socket.disconnect();}
