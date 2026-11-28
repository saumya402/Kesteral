import test from'node:test';
import assert from'node:assert/strict';
import{selectReport,selectIdea,ideasForReport,selectionFromSearch,selectionSearch}from'../src/deckSelection.js';

const ideas=[{_id:'idea-a',report:'report-a'},{_id:'idea-b',report:{_id:'report-b'}}];

test('selecting a report then its idea keeps both selected',()=>{
  let state=selectReport({reportId:'',ideaId:''},'report-a',ideas);
  state=selectIdea(state,'idea-a',ideas);
  assert.deepEqual(state,{reportId:'report-a',ideaId:'idea-a'});
  assert.deepEqual(ideasForReport(ideas,state.reportId).map(x=>x._id),['idea-a']);
});

test('selecting an idea sets its parent report',()=>{
  assert.deepEqual(selectIdea({reportId:'',ideaId:''},'idea-b',ideas),{reportId:'report-b',ideaId:'idea-b'});
});

test('changing report clears only a non-matching idea',()=>{
  assert.deepEqual(selectReport({reportId:'report-a',ideaId:'idea-a'},'report-b',ideas),{reportId:'report-b',ideaId:''});
  assert.deepEqual(selectReport({reportId:'report-a',ideaId:'idea-a'},'',ideas),{reportId:'',ideaId:'idea-a'});
});

test('query parameters restore and update linked selection',()=>{
  const restored=selectionFromSearch('?report=report-a&idea=idea-a');
  assert.deepEqual(restored,{reportId:'report-a',ideaId:'idea-a'});
  assert.equal(selectionSearch('keep=yes',restored).toString(),'keep=yes&report=report-a&idea=idea-a');
});
