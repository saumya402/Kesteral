import test from 'node:test';
import assert from 'node:assert/strict';
import {crawlOfficialWebsite} from '../src/providers/crawler.js';
import {collectCompanyEvidence} from '../src/research/evidence.js';
import {ResearchProviderError,validatePublicWebsite} from '../src/research/contracts.js';

test('rejects local and private-address website inputs',()=>{
  for(const url of ['http://localhost:3000','http://127.0.0.1','file:///tmp/test'])assert.throws(()=>validatePublicWebsite(url),ResearchProviderError);
});
test('crawler extracts readable official pages and follows only same-origin links',async()=>{
  const html='<html><head><title>Example Company</title></head><body><main>We provide software training, technical workshops, course support, and practical learning programs for students and professional teams.</main><a href="/about">About</a><a href="https://other.test/track">Other</a></body></html>';
  const fetcher=async()=>new Response(html,{status:200,headers:{'content-type':'text/html'}}),resolver=async()=>[{address:'93.184.216.34',family:4}];
  const pages=await crawlOfficialWebsite('https://example.com',{fetcher,resolver,diagnostic:()=>{}});
  assert.equal(pages.length,2);assert.match(pages[0].text,/software training/);assert.ok(pages.every(p=>new URL(p.url).hostname==='example.com'));
});
test('crawler reports blocked access distinctly',async()=>{
  const fetcher=async()=>new Response('Forbidden',{status:403,headers:{'content-type':'text/html'}}),resolver=async()=>[{address:'93.184.216.34',family:4}];
  await assert.rejects(()=>crawlOfficialWebsite('https://example.com',{fetcher,resolver,diagnostic:()=>{}}),error=>error.code==='WEBSITE_ACCESS_BLOCKED');
});
test('crawler identifies a JavaScript-only shell',async()=>{
  const html='<html><head><title>App</title></head><body><div id="root"></div><script src="app.js"></script></body></html>',fetcher=async()=>new Response(html,{status:200,headers:{'content-type':'text/html'}}),resolver=async()=>[{address:'93.184.216.34',family:4}];
  await assert.rejects(()=>crawlOfficialWebsite('https://example.com',{fetcher,resolver,diagnostic:()=>{}}),error=>error.code==='WEBSITE_JAVASCRIPT_REQUIRED');
});
test('pasted information remains usable and labeled after website failure',async()=>{
  const crawler=async()=>{throw new ResearchProviderError('blocked','WEBSITE_ACCESS_BLOCKED')},result=await collectCompanyEvidence({identity:{website:'https://example.com'},companyInfo:'Example Company provides public training and support services.'},{crawler});
  assert.equal(result.evidence.length,1);assert.equal(result.sources[0].type,'user_provided');assert.match(result.evidence[0].label,/not independently verified/i);
});
test('empty research evidence stops before AI analysis',async()=>{
  const crawler=async()=>{throw new ResearchProviderError('blocked','WEBSITE_ACCESS_BLOCKED')};
  await assert.rejects(()=>collectCompanyEvidence({identity:{website:'https://example.com'},companyInfo:''},{crawler}),error=>error.code==='WEBSITE_ACCESS_BLOCKED');
});
