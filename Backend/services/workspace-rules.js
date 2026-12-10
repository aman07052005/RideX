const fail=(message,status=400)=>Object.assign(new Error(message),{status});
const roles=['rider','driver'];
const next={assigned:'arrived',arrived:'ongoing',ongoing:'completed'};
function transition(role,action,expected){
 if(role==='driver'&&action==='accept'&&expected==='requested')return {status:'assigned',active:true};
 if(role==='driver'&&action==='next'&&typeof expected==='string'&&Object.hasOwn(next,expected))return {status:next[expected],active:next[expected]!=='completed'};
 if(role==='rider'&&action==='cancel'&&['requested','assigned','arrived'].includes(expected))return {status:'cancelled',active:false};
 throw fail('Invalid ride transition.',409);
}
function registration(body){
 const name=typeof body.name==='string'?body.name.trim():'',email=typeof body.email==='string'?body.email.trim().toLowerCase():'',password=body.password;
 if(name.length<2||name.length>60||email.length>150||!/^\S+@\S+\.\S+$/.test(email)||typeof password!=='string'||password.length<10||Buffer.byteLength(password)>72||!roles.includes(body.role))throw fail('Enter a name, valid email, password of 10–72 bytes and rider or driver role.');
 return {name,email,password,role:body.role};
}
module.exports={fail,transition,registration};
