import test from'node:test';
import assert from'node:assert/strict';
import{emailBody}from'../src/email.js';

test('uses the saved generated outreach email when available',()=>{assert.equal(emailBody({pitch:{outreachEmail:'  Saved complete email  '}}),'Saved complete email')});
test('builds a non-empty draft from saved idea fields when outreach email is missing',()=>{const body=emailBody({title:'Invoice automation',problem:'Manual invoice handling is slow.',solution:'Automate extraction and review.',benefits:['Faster processing']});assert.match(body,/Invoice automation/);assert.match(body,/Manual invoice handling/);assert.match(body,/short discussion/)});
