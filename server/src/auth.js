import jwt from 'jsonwebtoken'; import {config} from './config.js'; import {User} from './models.js';
export const COOKIE='pitchpilot_session';
export function issue(res,user){const token=jwt.sign({sub:user.id,org:String(user.organization),roles:user.roles},config.secret,{expiresIn:'8h'});res.cookie(COOKIE,token,{httpOnly:true,sameSite:'lax',secure:config.isProd,maxAge:8*60*60*1000,path:'/'});}
export async function requireAuth(req,res,next){try{const data=jwt.verify(req.cookies[COOKIE],config.secret);const user=await User.findById(data.sub);if(!user)return res.status(401).json({error:'Authentication required'});req.user=user;next();}catch{return res.status(401).json({error:'Authentication required'});}}
export const roles=(...allowed)=>(req,res,next)=>allowed.some(r=>req.user.roles.includes(r))?next():res.status(403).json({error:'You do not have permission for this action'});
export const scope=(query,req)=>({...query,organization:req.user.organization});
