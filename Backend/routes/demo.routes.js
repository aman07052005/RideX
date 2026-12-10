const express=require('express');
const cookieParser=require('cookie-parser');
const {session,book,act,rate,terminal}=require('../services/demo-session');
const {roadRoute,keyFor,routingEnabled}=require('../services/demo-routing');
const router=express.Router();
const planner=import('../../frontend/src/lib/planner.mjs');
const demo=import('../../frontend/src/lib/demo.mjs');
router.use(express.json({limit:'8kb'}),cookieParser());
router.use((req,res,next)=>{
  res.set('Cache-Control','no-store');
  // Same-origin browser requests only; do not accept cross-site writes.
  if(req.get('sec-fetch-site')==='cross-site')return res.status(403).json({message:'Cross-site request rejected.'});
  if(req.method!=='GET'&&!req.is('application/json'))return res.status(415).json({message:'JSON required.'});
  try{const s=session(req.cookies.rx_demo);req.demo=s;
    if(req.cookies.rx_demo!==s.id)res.cookie('rx_demo',s.id,{httpOnly:true,sameSite:'strict',secure:process.env.DEMO_SECURE_COOKIE==='true',maxAge:7200000,path:'/api/demo'});
    const now=Date.now();if(now-s.window>=60000){s.window=now;s.calls=0;}
    if(++s.calls>60)return res.status(429).json({message:'Too many demo requests.'});next();
  }catch(e){next(e);}
});
const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res)).catch(next);
const invalid=()=>Object.assign(new Error('Select two different supported landmarks in the same city.'),{status:400});
async function locations(a,b){const {landmarks,sameCityPair}=await planner;const from=landmarks.find(p=>p.id===a),to=landmarks.find(p=>p.id===b);if(!sameCityPair(from,to))throw invalid();return {from,to};}
const view=s=>({ride:s.ride,history:s.history,routingEnabled:routingEnabled(),routingProvider:"osrm",activeRoute:s.ride&&!terminal(s.ride)&&s.ride.source==='osrm'?s.routes.get(`${s.ride.fromId}:${s.ride.toId}`)||null:null});
router.get('/state',(req,res)=>res.json(view(req.demo)));
router.post('/route',wrap(async(req,res)=>{const {from,to}=await locations(req.body.from,req.body.to);const route=await roadRoute(from,to);if(!route)return res.status(503).json({message:'Road routing is disabled; estimated fares remain available.'});req.demo.routes.set(keyFor(from,to),route);res.json(route);}));
router.post('/book',wrap(async(req,res)=>{
 const {from,to}=await locations(req.body.from,req.body.to),{vehicles}=await demo,{estimate,fareFor}=await planner;
 const vehicle=vehicles.find(v=>v.id===req.body.vehicle),party=req.body.party;
 if(!vehicle||!Number.isInteger(party)||party<1||party>vehicle.seats)return res.status(400).json({message:'Invalid vehicle or passenger count.'});
 const route=req.body.road===true?req.demo.routes.get(keyFor(from,to)):null;
 if(req.body.road===true&&!route)return res.status(409).json({message:'Recalculate the road route first.'});
 const quote=fareFor(route||estimate(from,to),vehicle);book(req.demo,{from,to,vehicle,party,quote});res.status(201).json(view(req.demo));
}));
router.post('/action',wrap(async(req,res)=>{const {advance}=await demo;act(req.demo,req.body.id,req.body.expected,req.body.action,advance);res.json(view(req.demo));}));
router.post('/rate',wrap(async(req,res)=>{rate(req.demo,req.body.id,req.body.rating);res.json(view(req.demo));}));
router.use((err,req,res,next)=>{if(res.headersSent)return next(err);res.status(err.status>=400&&err.status<=599?err.status:500).json({message:err.status&&err.status<500?err.message:'Demo service unavailable. Try again.'});});
module.exports=router;
