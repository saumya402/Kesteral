import {z} from 'zod';
import {isIP} from 'node:net';

const textList=z.array(z.string().trim().min(1).max(500)).max(20).default([]);
const opportunitySchema=z.object({
  title:z.string().min(2).max(160),summary:z.string().max(800),department:z.string().default('Cross-functional'),targetUser:z.string().default('To be confirmed'),problem:z.string().max(1200),fit:z.string().default('Requires validation'),
  evidence:textList,sourceReferences:z.array(z.number().int().min(0)).default([]),assumptions:textList,missingInformation:textList,solution:z.string().max(1500),aiRole:z.string().max(1000),automationRole:z.string().max(1000),example:z.object({input:z.string(),aiAction:z.string(),output:z.string(),nextAction:z.string(),humanHandoff:z.string(),failureBehavior:z.string()}).default({input:'Illustrative input to be defined',aiAction:'Assist within approved scope',output:'Illustrative reviewed output',nextAction:'Human confirms next action',humanHandoff:'Escalate uncertainty',failureBehavior:'Stop and request human review'}),trigger:z.string().default('User-initiated'),workflowSteps:textList,requiredData:textList,integrations:textList,humanOversight:z.string().default('Human review required'),
  benefits:textList,benefitType:z.string().default('Efficiency'),benefitCausalLink:z.string().default('Validate during pilot'),effort:z.enum(['Low','Low–medium','Medium','Medium–high','High']),dependencies:textList,risks:textList,pilot:z.string().max(1200),metrics:textList,questions:textList,
  scores:z.object({value:z.number().int().min(1).max(5),effort:z.number().int().min(1).max(5),data:z.number().int().min(1).max(5),integration:z.number().int().min(1).max(5),risk:z.number().int().min(1).max(5),pilot:z.number().int().min(1).max(5)}),rankingExplanation:z.string().max(1000)
});

export const researchSchema=z.object({
  officialName:z.string().min(2).max(160),officialWebsite:z.string().url(),location:z.string().max(200).default('Unknown'),industry:z.string().max(200).default('Unknown'),summary:z.string().min(20).max(2500),products:textList,customers:textList,priorities:textList,workflows:textList,developments:textList,gaps:textList,
  claims:z.array(z.object({id:z.string().max(40),text:z.string().max(700),kind:z.enum(['verified','assumption','recommendation']),sourceIndexes:z.array(z.number().int().min(0)).max(10)})).max(40),opportunities:z.array(opportunitySchema).min(1).max(6)
});

export class ResearchProviderError extends Error{constructor(message,code='PROVIDER_ERROR'){super(message);this.name='ResearchProviderError';this.code=code}}

export function validatePublicWebsite(input){let url;try{url=new URL(input)}catch{throw new ResearchProviderError('Enter a valid official website URL.','INVALID_URL')}if(url.protocol!=='https:'&&url.protocol!=='http:')throw new ResearchProviderError('Only public HTTP or HTTPS websites can be researched.','INVALID_URL');const host=url.hostname.toLowerCase();if(host==='localhost'||host.endsWith('.local')||isIP(host)||host==='0.0.0.0')throw new ResearchProviderError('Private or local network addresses cannot be researched.','UNSAFE_URL');url.username='';url.password='';url.hash='';return url.toString()}
