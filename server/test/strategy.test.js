import test from 'node:test';
import assert from 'node:assert/strict';
import {runStrategyStages} from '../src/strategy.js';

const solution={buildVsBuy:{options:[{approach:'Hybrid'}],recommendation:'Start bounded.',reasons:[],assumptions:[]}};
const pilot={pilotPlan:{hypothesis:'Test one workflow.',successCriteria:['Compare with baseline']}};
const brief={meetingBrief:{companySummary:'Saved company summary.',nextStep:'Review scope.'}};
const context=()=>({idea:{buildVsBuy:{options:[]},pilotPlan:{},meetingBrief:{},async save(){}},report:{summary:'Saved'},audience:'Business owner'});

test('successful strategy stages are retained when pilot validation fails',async()=>{
  const saved=[],terminal=[],provider={
    generateSolutionBlueprint:async()=>solution,
    generatePilotPlan:async()=>{throw Object.assign(new Error('invalid'),{code:'SCHEMA_VALIDATION_ERROR',operation:'pilot_plan'})},
    generateMeetingBrief:async()=>brief
  };
  const result=await runStrategyStages({...context(),provider,save:async(idea,name)=>saved.push({name,hasSolution:Boolean(idea.buildVsBuy?.options?.length),hasBrief:Boolean(idea.meetingBrief?.companySummary)}),finish:async name=>terminal.push([name,'complete']),fail:async(name,error)=>terminal.push([name,error.code])});
  assert.deepEqual(result.completed,['solution','brief']);
  assert.deepEqual(result.failures,[{stage:'pilot',operation:'pilot_plan',code:'SCHEMA_VALIDATION_ERROR'}]);
  assert.equal(result.idea.buildVsBuy.options[0].approach,'Hybrid');
  assert.equal(result.idea.meetingBrief.companySummary,'Saved company summary.');
  assert.deepEqual(terminal,[['solution','complete'],['pilot','SCHEMA_VALIDATION_ERROR'],['brief','complete']]);
  assert.deepEqual(saved.map(x=>x.name),['solution','brief']);
});

test('retrying pilot calls only the missing pilot stage',async()=>{
  const calls=[],value=context();value.idea.buildVsBuy=solution.buildVsBuy;value.idea.meetingBrief=brief.meetingBrief;
  const provider={generateSolutionBlueprint:async()=>{calls.push('solution');return solution},generatePilotPlan:async()=>{calls.push('pilot');return pilot},generateMeetingBrief:async()=>{calls.push('brief');return brief}};
  const result=await runStrategyStages({...value,provider,stage:'pilot',regenerate:true});
  assert.deepEqual(calls,['pilot']);
  assert.deepEqual(result.completed,['pilot']);
  assert.equal(result.idea.pilotPlan.hypothesis,'Test one workflow.');
});

test('duplicate stage requests do not call the provider',async()=>{
  let calls=0,failed=0;
  const provider={generatePilotPlan:async()=>{calls++;return pilot}};
  const result=await runStrategyStages({...context(),provider,stage:'pilot',start:async()=>null,fail:async()=>failed++});
  assert.equal(calls,0);assert.equal(failed,0);
  assert.deepEqual(result.failures,[{stage:'pilot',operation:'pilot_plan',code:'GENERATION_IN_PROGRESS'}]);
});

test('timeout ends the stage through the failure cleanup hook',async()=>{
  const terminal=[];
  const provider={generatePilotPlan:async()=>{throw Object.assign(new Error('timeout'),{code:'TIMEOUT',operation:'pilot_plan'})}};
  const result=await runStrategyStages({...context(),provider,stage:'pilot',fail:async(name,error)=>terminal.push([name,error.code])});
  assert.deepEqual(terminal,[['pilot','TIMEOUT']]);
  assert.deepEqual(result.failures,[{stage:'pilot',operation:'pilot_plan',code:'TIMEOUT'}]);
});
