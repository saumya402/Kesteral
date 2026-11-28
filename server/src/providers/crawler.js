import {load} from 'cheerio';
import {lookup} from 'node:dns/promises';
import {isIP} from 'node:net';
import {ResearchProviderError,validatePublicWebsite} from '../research/contracts.js';

const MAX_PAGES=5,MAX_BYTES=3_000_000,MAX_TEXT=18_000,MIN_TEXT=80;

export async function crawlOfficialWebsite(input,{fetcher=fetch,resolver=lookup,diagnostic=defaultDiagnostic}={}){
  const root=new URL(validatePublicWebsite(input));
  diagnostic('crawl_started',{host:root.hostname,websitePresent:true});
  try{await assertPublicHost(root.hostname,resolver)}catch(error){diagnostic('url_rejected',{host:root.hostname,reason:safeReason(error)});throw new ResearchProviderError('The company website did not resolve to a permitted public address.','UNSAFE_URL')}
  const queue=[root.toString()],seen=new Set(),pages=[],failures=[];
  while(queue.length&&pages.length<MAX_PAGES){
    const url=queue.shift();if(seen.has(url))continue;seen.add(url);
    let result;
    try{result=await fetchPage(url,{fetcher,resolver,diagnostic})}
    catch(error){failures.push(error);diagnostic('page_failed',{host:safeHost(url),code:error.code||'WEBSITE_FETCH_FAILED',reason:safeReason(error)});continue}
    if(!result)continue;
    pages.push({title:result.title,url:result.url,text:result.text});
    for(const link of result.links){if(queue.length+seen.size>=20)break;try{const next=new URL(link,result.url);next.hash='';if(next.origin===root.origin&&/^https?:$/.test(next.protocol)&&isUsefulPath(next.pathname)&&!seen.has(next.toString()))queue.push(next.toString())}catch{}}
  }
  diagnostic('crawl_completed',{host:root.hostname,pageCount:pages.length,evidenceChars:pages.reduce((n,p)=>n+p.text.length,0),failureCount:failures.length});
  if(!pages.length)throw bestFailure(failures);
  return pages;
}

async function fetchPage(start,{fetcher,resolver,diagnostic,maxBytes=MAX_BYTES,userAgent='KestrelResearch/1.0 (+local business research app)',allowedHost}){
  let current=new URL(start);
  for(let redirects=0;redirects<4;redirects++){
    try{await assertPublicHost(current.hostname,resolver)}catch{throw typed('A redirect resolved to a private or local address.','UNSAFE_REDIRECT')}
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10_000);let response;
    try{response=await fetcher(current,{redirect:'manual',signal:controller.signal,headers:{'User-Agent':userAgent,'Accept':'text/html,application/xhtml+xml,text/plain'}})}
    catch(error){if(error?.name==='AbortError'||/abort|timeout/i.test(String(error?.message)))throw typed('The website request timed out.','WEBSITE_TIMEOUT');throw typed('The website could not be reached.','WEBSITE_FETCH_FAILED')}
    finally{clearTimeout(timer)}
    const type=(response.headers.get('content-type')||'').toLowerCase();
    diagnostic('fetch_response',{host:current.hostname,httpStatus:response.status,contentType:type.slice(0,120),redirects});
    if(response.status>=300&&response.status<400){const location=response.headers.get('location');if(!location)throw typed('The website returned a redirect without a destination.','INVALID_REDIRECT');const next=new URL(location,current);if(!/^https?:$/.test(next.protocol)||allowedHost&&next.hostname.replace(/^www\./,'')!==allowedHost.replace(/^www\./,''))throw typed('The website redirected outside the permitted website.','UNSAFE_REDIRECT');diagnostic('redirect_followed',{fromHost:current.hostname,toHost:next.hostname,httpStatus:response.status});current=next;continue}
    if(response.status===401||response.status===403||response.status===429)throw typed(`The website refused automated access (HTTP ${response.status}).`,'WEBSITE_ACCESS_BLOCKED');
    if(!response.ok)throw typed(`The website returned HTTP ${response.status}.`,'WEBSITE_HTTP_ERROR');
    if(!type.includes('text/html')&&!type.includes('text/plain'))throw typed(`The website returned unsupported content type ${type||'unknown'}.`,'UNSUPPORTED_CONTENT');
    const length=Number(response.headers.get('content-length')||0);if(length>maxBytes)throw typed('The website response was too large to process safely.','RESPONSE_TOO_LARGE');
    const html=await readLimited(response,maxBytes),$=load(html);$('script,style,noscript,svg,iframe,form').remove();
    const title=$('title').first().text().trim()||current.hostname,text=$('main,article').text().trim()||$('body').text().trim(),clean=text.replace(/\s+/g,' ').slice(0,MAX_TEXT),links=$('a[href]').map((_,a)=>$(a).attr('href')).get();
    diagnostic('text_extracted',{host:current.hostname,contentType:type.slice(0,120),responseChars:html.length,extractedTextChars:clean.length});
    if(clean.length<MIN_TEXT){const javascriptShell=/<script\b/i.test(html)&&(/__next|webpack|root|app/i.test(html));throw typed(javascriptShell?'The website appears to require JavaScript before meaningful text is available.':'The website returned no meaningful readable text.',javascriptShell?'WEBSITE_JAVASCRIPT_REQUIRED':'EMPTY_EXTRACTION')}
    return{title:title.slice(0,200),url:current.toString(),text:clean,links,html};
  }
  throw typed('The website redirected too many times.','TOO_MANY_REDIRECTS');
}

export async function crawlAutomationWebsite(input,{fetcher=fetch,resolver=lookup,diagnostic=defaultDiagnostic}={}){
 const root=new URL(validatePublicWebsite(input));if(root.protocol!=='https:')throw typed('Automation scans require an HTTPS company website.','HTTPS_REQUIRED');await assertPublicHost(root.hostname,resolver);const rules=await readRobots(root,{fetcher,resolver,diagnostic}),queue=[root.toString()],seen=new Set(),pages=[];
 while(queue.length&&pages.length<8){const url=queue.shift();if(seen.has(url))continue;seen.add(url);const parsed=new URL(url);if(!robotsAllows(parsed.pathname,rules)||!isUsefulPath(parsed.pathname))continue;let page;try{page=await fetchPage(url,{fetcher,resolver,diagnostic,maxBytes:2_000_000,userAgent:'KestrelAutomationScanner/1.0 (+read-only public website analysis)',allowedHost:root.hostname})}catch(error){diagnostic('automation_page_failed',{host:parsed.hostname,code:error.code||'WEBSITE_FETCH_FAILED'});continue}pages.push({title:page.title,url:page.url,html:page.html});for(const link of page.links){try{const next=new URL(link,page.url);next.hash='';if(next.protocol==='https:'&&next.hostname.replace(/^www\./,'')===root.hostname.replace(/^www\./,'')&&!seen.has(next.toString())&&queue.length<30)queue.push(next.toString())}catch{}}}
 if(!pages.length)throw typed('No public pages permitted by the website could be scanned.','NO_EVIDENCE');return pages;
}
async function readRobots(root,{fetcher,resolver,diagnostic}){try{await assertPublicHost(root.hostname,resolver);const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10_000),response=await fetcher(new URL('/robots.txt',root),{redirect:'manual',signal:controller.signal,headers:{'User-Agent':'KestrelAutomationScanner/1.0 (+read-only public website analysis)','Accept':'text/plain'}});clearTimeout(timer);if(!response.ok)return[];return(await readLimited(response,200_000)).split(/\r?\n/).map(x=>x.trim()).filter(x=>/^disallow:/i.test(x)).map(x=>x.split(':').slice(1).join(':').trim()).filter(Boolean)}catch(error){diagnostic('robots_unavailable',{host:root.hostname,reason:safeReason(error)});return[]}}
function robotsAllows(path,rules){return!rules.some(rule=>rule==='/'||path.startsWith(rule.replace(/\*.*$/,'')))}

function bestFailure(failures){
  const error=failures.find(x=>x.code==='WEBSITE_ACCESS_BLOCKED')||failures.find(x=>x.code==='WEBSITE_JAVASCRIPT_REQUIRED')||failures.find(x=>x.code==='WEBSITE_TIMEOUT')||failures[0];
  if(error instanceof ResearchProviderError)return error;
  return new ResearchProviderError('The official website could not be read. Paste company information or configure an approved search integration.','WEBSITE_UNAVAILABLE');
}
function typed(message,code){return new ResearchProviderError(message,code)}
function safeReason(error){return String(error?.message||error?.name||'Unknown error').slice(0,180)}
function safeHost(value){try{return new URL(value).hostname}catch{return'unknown'}}
function defaultDiagnostic(event,data){if(process.env.NODE_ENV==='production')return;console.warn(JSON.stringify({scope:'website_research',event,...data}))}
async function readLimited(response,limit){if(!response.body)return(await response.text()).slice(0,limit);const reader=response.body.getReader();let size=0,chunks=[];while(true){const{done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw typed('The website response was too large to process safely.','RESPONSE_TOO_LARGE')}chunks.push(value)}const all=new Uint8Array(size);let offset=0;for(const chunk of chunks){all.set(chunk,offset);offset+=chunk.byteLength}return new TextDecoder().decode(all)}
async function assertPublicHost(host,resolver){if(host==='localhost'||host.endsWith('.local')||isPrivateIp(host))throw new Error('Private host');const records=await resolver(host,{all:true});if(!records.length||records.some(x=>isPrivateIp(x.address)))throw new Error('Private host')}
function isPrivateIp(value){if(!isIP(value))return false;if(value.includes(':')){const v=value.toLowerCase();return v==='::1'||v.startsWith('fc')||v.startsWith('fd')||v.startsWith('fe80:')}const p=value.split('.').map(Number);return p[0]===10||p[0]===127||p[0]===0||p[0]===169&&p[1]===254||p[0]===172&&p[1]>=16&&p[1]<=31||p[0]===192&&p[1]===168}
function isUsefulPath(path){return !/\.(jpg|jpeg|png|gif|svg|webp|pdf|zip|mp4|mp3|css|js)$/i.test(path)&&!/(login|signin|cart|checkout|privacy|terms)/i.test(path)}
