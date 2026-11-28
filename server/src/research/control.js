import { randomUUID } from 'node:crypto';

const activeByUser=new Map();
let activeGlobal=0;
export const diagnosticId=()=>randomUUID().slice(0,8);
export const normalizedDomain=value=>{try{return new URL(value).hostname.toLowerCase().replace(/^www\./,'')}catch{return''}};
export const normalizedIdentity=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();

export async function researchUsage({Audit,user,config,now=new Date()}){
  const admin=user.roles?.includes('admin'),multiplier=admin?config.research.adminMultiplier:1;
  const dayStart=new Date(now);dayStart.setHours(0,0,0,0);
  const hourStart=new Date(now);hourStart.setMinutes(0,0,0);
  const query={actor:user._id,action:'report.researched','metadata.mode':'live',createdAt:{$gte:dayStart}};
  const [day,hour]=await Promise.all([Audit.countDocuments(query),Audit.countDocuments({...query,createdAt:{$gte:hourStart}})]);
  const dayLimit=config.research.perUserDay*multiplier,hourLimit=config.research.perUserHour*multiplier;
  const dayReset=new Date(dayStart.getTime()+86400000),hourReset=new Date(hourStart.getTime()+3600000);
  const limited=day>=dayLimit||hour>=hourLimit,resetAt=day>=dayLimit?dayReset:hourReset;
  return{day:{used:day,limit:dayLimit,resetAt:dayReset},hour:{used:hour,limit:hourLimit,resetAt:hourReset},used:day,limit:dayLimit,resetAt,limited,activeUser:activeByUser.get(String(user._id))||0,activeGlobal};
}

export function reserveResearch(userId,config){
  const key=String(userId),current=activeByUser.get(key)||0;
  if(current>=config.research.concurrentUser||activeGlobal>=config.research.concurrentGlobal)return null;
  activeByUser.set(key,current+1);activeGlobal++;
  let released=false;
  return()=>{if(released)return;released=true;const next=(activeByUser.get(key)||1)-1;if(next)activeByUser.set(key,next);else activeByUser.delete(key);activeGlobal=Math.max(0,activeGlobal-1)};
}

export function internalLimitPayload(usage,id){
  const period=usage.hour.used>=usage.hour.limit?usage.hour:usage.day;
  return{error:`You've used ${period.used} of ${period.limit} live research runs for this period. Resets at ${new Date(period.resetAt).toLocaleString()}. Diagnostic ID: ${id}.`,code:'RESEARCH_LIMIT_INTERNAL',diagnosticId:id,used:period.used,limit:period.limit,resetAt:period.resetAt};
}
