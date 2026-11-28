import {crawlOfficialWebsite} from '../providers/crawler.js';
import {ResearchProviderError} from './contracts.js';

export async function collectCompanyEvidence({identity,companyInfo=''},{crawler=crawlOfficialWebsite}={}){
  const evidence=[],sources=[],warnings=[];
  diagnostic('collection_started',{websitePresent:Boolean(identity.website),pastedInformationPresent:Boolean(String(companyInfo||'').trim())});
  let websiteError;
  if(identity.website){try{const pages=await crawler(identity.website);for(const page of pages){const text=String(page.text||'').trim();if(!text)continue;const index=sources.length;sources.push({title:page.title,url:page.url,publisher:new URL(page.url).hostname,type:'official_website',retrievedAt:new Date(),claimIds:[]});evidence.push({sourceIndex:index,label:`Retrieved official website: ${page.title}`,text})}}catch(error){websiteError=error;warnings.push(`Official website could not be collected: ${error.message}`)}}
  const pasted=String(companyInfo||'').trim();if(pasted){const index=sources.length;sources.push({title:'Information pasted by user',url:'user-provided:company-information',publisher:'Kestrel user',type:'user_provided',retrievedAt:new Date(),claimIds:[]});evidence.push({sourceIndex:index,label:'User-provided company information (not independently verified)',text:pasted.slice(0,20000)})}
  diagnostic('collection_completed',{sourceCount:sources.length,evidenceCount:evidence.length,retrievedSourceCount:sources.filter(x=>x.type==='official_website').length,userProvidedSourceCount:sources.filter(x=>x.type==='user_provided').length});
  if(!evidence.length){if(websiteError instanceof ResearchProviderError)throw websiteError;throw new ResearchProviderError('No research evidence is available. Supply a readable public company website or paste company information.','NO_EVIDENCE')}
  return{evidence,sources,warnings};
}
function diagnostic(event,data){if(process.env.NODE_ENV==='production')return;console.warn(JSON.stringify({scope:'evidence_collection',event,...data}))}
