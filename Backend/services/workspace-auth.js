const jwt=require('jsonwebtoken'),bcrypt=require('bcrypt');
const {Account,Ride}=require('../models/workspace.model');
const {fail}=require('./workspace-rules');
const secret=()=>process.env.WORKSPACE_JWT_SECRET;
const issue=account=>jwt.sign({sub:String(account._id)},secret(),{algorithm:'HS256',expiresIn:'2h',issuer:'ridex-workspace',audience:'ridex-workspace'});
async function verify(token){
 let claims;try{claims=jwt.verify(token,secret(),{algorithms:['HS256'],issuer:'ridex-workspace',audience:'ridex-workspace'});}catch{throw fail('Sign in again.',401);}
 if(typeof claims.sub!=='string'||! /^[a-f0-9]{24}$/i.test(claims.sub))throw fail('Invalid account.',401);
 const account=await Account.findById(claims.sub);if(!account)throw fail('Sign in again.',401);return {account,exp:claims.exp};
}
async function initialize(){
 if(!secret()||secret().length<32)throw Error('WORKSPACE_JWT_SECRET must be at least 32 characters');
 await Promise.all([Account.init(),Ride.init()]);
 const email=process.env.WORKSPACE_ADMIN_EMAIL?.trim().toLowerCase(),password=process.env.WORKSPACE_ADMIN_PASSWORD;
 if(!email&&!password)return;
 if(!email||!/^\S+@\S+\.\S+$/.test(email)||!password||password.length<12||Buffer.byteLength(password)>72)throw Error('Set a valid admin email and password (12–72 bytes)');
 const existing=await Account.findOne({email});if(existing){if(existing.role!=='admin')throw Error('Admin email belongs to a non-admin account');return;}
 await Account.create({name:'RideX Administrator',email,passwordHash:await bcrypt.hash(password,12),role:'admin'});
}
module.exports={issue,verify,initialize};
