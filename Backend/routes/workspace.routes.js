const express=require('express'),bcrypt=require('bcrypt'),mongoose=require('mongoose');
const {Account,Ride}=require('../models/workspace.model');
const {issue,verify}=require('../services/workspace-auth');
const {changed}=require('../services/workspace-socket');
const {fail,transition,registration}=require('../services/workspace-rules');
const {roadRoute}=require('../services/demo-routing');
const lib=Promise.all([import('../../frontend/src/lib/planner.mjs'),import('../../frontend/src/lib/demo.mjs')]);
const router=express.Router(),wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res)).catch(next),publicAccount=a=>({id:a.id,name:a.name,role:a.role,cityId:a.cityId});
const attempts=new Map();
function throttle(req,res,next){const now=Date.now();for(const [k,v] of attempts)if(v.until<now)attempts.delete(k);const key=req.ip;let bucket=attempts.get(key);if(!bucket){if(attempts.size>=2000)return next(fail('Try again later.',429));bucket={count:0,until:now+600000};attempts.set(key,bucket);}if(++bucket.count>20)return next(fail('Too many authentication attempts. Try again later.',429));next();}
router.use(express.json({limit:'8kb'}),(req,res,next)=>{res.set('Cache-Control','no-store');if(req.method!=='GET'&&!req.is('application/json'))return next(fail('JSON required.',415));next();});
router.get('/config',(req,res)=>res.json({enabled:true,signup:process.env.WORKSPACE_SIGNUP==='true'}));
router.post('/register',throttle,wrap(async(req,res)=>{
 if(process.env.WORKSPACE_SIGNUP!=='true')throw fail('Registration is disabled.',403);
 const {name,email,password,role}=registration(req.body),[p]=await lib,cityId=req.body.cityId;if(!p.cities.some(c=>c.id===cityId))throw fail('Choose a supported city.');
 const a=await Account.create({name,email,passwordHash:await bcrypt.hash(password,12),role,cityId});res.status(201).json({token:issue(a),account:publicAccount(a)});
}));
router.post('/login',throttle,wrap(async(req,res)=>{const email=typeof req.body.email==='string'?req.body.email.trim().toLowerCase():'',password=req.body.password;if(email.length>150||typeof password!=='string'||Buffer.byteLength(password)>72)throw fail('Invalid credentials.',401);const a=await Account.findOne({email}).select('+passwordHash');if(!a||!await bcrypt.compare(password,a.passwordHash))throw fail('Invalid credentials.',401);res.json({token:issue(a),account:publicAccount(a)});}));
router.use((req,res,next)=>{const header=req.get('authorization')||'';if(!header.startsWith('Bearer '))return next(fail('Sign in required.',401));verify(header.slice(7)).then(({account})=>{req.account=account;next();},next);});
router.get('/state',wrap(async(req,res)=>{
 const a=req.account,filter=a.role==='rider'?{riderId:a._id}:a.role==='driver'?{driverId:a._id}:{};
 if(a.role==='admin'){
  const [accounts,summary,recent]=await Promise.all([Account.aggregate([{$group:{_id:'$role',count:{$sum:1}}}]),Ride.aggregate([{$group:{_id:{city:'$cityId',status:'$status'},count:{$sum:1},fare:{$sum:{$cond:[{$eq:['$status','completed']},'$fare',0]}}}}]),Ride.find().sort({createdAt:-1}).limit(30).select('-riderId -driverId').lean()]);return res.json({account:publicAccount(a),accounts,summary,rides:recent,available:[]});
 }
 const [active,history,available]=await Promise.all([Ride.findOne({...filter,active:true}).lean(),Ride.find({...filter,active:false}).sort({createdAt:-1}).limit(50).lean(),a.role==='driver'?Ride.find({cityId:a.cityId,status:'requested',active:true}).select('-riderId -driverId').sort({createdAt:1}).limit(30).lean():[]]);res.json({account:publicAccount(a),active,rides:history,available});
}));
router.post('/book',wrap(async(req,res)=>{
 const a=req.account;if(a.role!=='rider')throw fail('Riders only.',403);const [p,d]=await lib,from=p.landmarks.find(x=>x.id===req.body.from),to=p.landmarks.find(x=>x.id===req.body.to),vehicle=d.vehicles.find(x=>x.id===req.body.vehicle),party=req.body.party;if(!p.sameCityPair(from,to)||!vehicle||!Number.isInteger(party)||party<1||party>vehicle.seats)throw fail('Choose valid landmarks, vehicle and passenger count.');
 let route=p.estimate(from,to);if(req.body.road===true){route=await roadRoute(from,to);if(!route)throw fail('Road routing disabled. Use estimated fare.',503);}
 const q=p.fareFor(route,vehicle),ride=await Ride.create({riderId:a._id,cityId:from.cityId,fromId:from.id,toId:to.id,from:from.name,to:to.name,vehicle:vehicle.name,vehicleId:vehicle.id,party,distance:q.distance,minutes:q.minutes,fare:q.fare,source:q.source,status:'requested',active:true});changed(ride);res.status(201).json({id:ride.id});
}));
router.post('/action',wrap(async(req,res)=>{
 const a=req.account,{id,action,expected}=req.body;if(!mongoose.isValidObjectId(id))throw fail('Invalid ride id.');const update=transition(a.role,action,expected),filter={_id:id,status:expected,active:true};
 if(action==='accept'){filter.cityId=a.cityId;filter.driverId=null;update.driverId=a._id;}else if(a.role==='driver'){filter.driverId=a._id;}else{filter.riderId=a._id;}
 const ride=await Ride.findOneAndUpdate(filter,{$set:update},{new:true,runValidators:true});if(!ride)throw fail('Ride unavailable or state changed.',409);changed(ride);res.json({id:ride.id,status:ride.status});
}));
router.post('/rate',wrap(async(req,res)=>{const a=req.account,{id,rating}=req.body;if(a.role!=='rider')throw fail('Riders only.',403);if(!mongoose.isValidObjectId(id)||!Number.isInteger(rating)||rating<1||rating>5)throw fail('Invalid rating.');const ride=await Ride.findOneAndUpdate({_id:id,riderId:a._id,status:'completed'},{$set:{rating}},{new:true,runValidators:true});if(!ride)throw fail('Ride not found.',404);changed(ride);res.json({ok:true});}));
router.use((err,req,res,next)=>{if(res.headersSent)return next(err);const status=err.code===11000?409:err.status>=400&&err.status<=599?err.status:500;res.status(status).json({message:err.code===11000?'Account already exists or an active ride conflicts.':status<500?err.message:'Workspace temporarily unavailable.'});});
module.exports=router;
