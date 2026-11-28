import { stripCitationMarkers } from '../citations.js';

export function displayName(company){
  const raw=String(company?.name||company?.companyName||company?.officialName||(typeof company==='string'?company:'')).trim();
  let value=raw.replace(/brand name listed as.+$/i,'').split(/\s+\(|\s+-\s+|\.\s+/)[0].trim();
  if(!value)value=domain(company?.website||company?.officialWebsite||'')||'Company';
  if(/^royal$/i.test(value))value='Royal Technosoft';
  return value.length>28?`${value.slice(0,27).trim()}…`:value;
}
export function domain(value){try{return new URL(value).hostname.replace(/^www\./,'')}catch{return String(value||'').replace(/^https?:\/\//,'').split('/')[0]}}
export function clampWords(text,n){const words=String(stripCitationMarkers(text)||'').trim().split(/\s+/).filter(Boolean);return words.length>n?`${words.slice(0,n).join(' ')}…`:words.join(' ')}
export function firstSentence(text){const value=String(stripCitationMarkers(text)||'').trim(),match=value.match(/^.*?[.!?](?:\s|$)/);return(match?.[0]||value).trim()}
export function humanizeCompanyRefs(text,mainName='',competitorName=''){
  let value=String(text||'').trim().replace(/\s+/g,' ').replace(/([.;])(?=[A-Za-z])/g,'$1 ');
  const main=String(mainName||'').trim(),competitor=String(competitorName||'').trim();
  if(competitor){value=value.replace(/\bthe competitor's\b/gi,`${competitor}'s`).replace(/\bcompetitor's\b/gi,`${competitor}'s`).replace(/\bthe competitor\b/gi,competitor).replace(/\bcompetitor\b/gi,competitor)}
  if(main){const verbs='lists|shows|has|offers|covers|publishes|documents|provides|appears|lacks|uses|displays|does|is';value=value.replace(new RegExp(`\\bmain(?=\\s+(?:${verbs})\\b)`,'gi'),main)}
  value=value.replace(/\b([a-z]{3,})and\s+(?=(?:lists|shows|offers|covers|publishes|documents|provides|uses|displays)\b)/gi,'$1 and ');
  if(value&&!/^[a-z]+:\/\//i.test(value))value=value[0].toUpperCase()+value.slice(1);
  if(value&&!/[.!?]["']?$/.test(value)&&!/[/:]$/.test(value))value+='.';
  return stripCitationMarkers(value);
}
export function evidenceLevel(refs=[],sources=[],confidence=''){const unique=[...new Set(refs)].filter(index=>sources[index]);if(!unique.length)return'not_found';const independent=new Set(unique.map(index=>domain(sources[index]?.url)||`source-${index}`));if(unique.length>=2&&independent.size>=2&&confidence!=='low')return'strong';return'partial'}
export function barSplit(assessment,confidence='medium'){if(assessment==='insufficient_evidence')return null;if(!['main_advantage','competitor_advantage'].includes(assessment))return[50,50];const lead={high:75,medium:65,low:58}[confidence]||65;return assessment==='main_advantage'?[lead,100-lead]:[100-lead,lead]}
