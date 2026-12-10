const {Server}=require('socket.io');
const {verify}=require('./workspace-auth');
let io;
function initialize(server){
 io=new Server(server,{path:'/workspace-socket',maxHttpBufferSize:4096,allowRequest:(req,cb)=>{const origin=req.headers.origin;cb(null,!origin||origin===process.env.WORKSPACE_ORIGIN||(!process.env.WORKSPACE_ORIGIN&&origin===`http://${req.headers.host}`));}});
 io.use(async(socket,next)=>{try{socket.data.auth=await verify(socket.handshake.auth?.token);next();}catch{next(new Error('Unauthorized'));}});
 io.on('connection',socket=>{const {account,exp}=socket.data.auth;socket.join(`account:${account.id}`);if(account.role==='driver')socket.join(`drivers:${account.cityId}`);if(account.role==='admin')socket.join('admins');const timer=setTimeout(()=>socket.disconnect(true),Math.max(0,exp*1000-Date.now()));socket.on('disconnect',()=>clearTimeout(timer));});
}
function changed(ride){if(!io)return;let targets=io.to(`account:${ride.riderId}`).to(`drivers:${ride.cityId}`).to('admins');if(ride.driverId)targets=targets.to(`account:${ride.driverId}`);targets.emit('workspace:changed');}
module.exports={initialize,changed};
