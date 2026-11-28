import test from'node:test';
import assert from'node:assert/strict';
import{validateAuth}from'../src/authValidation.js';

test('login validation reports required and invalid email fields',()=>{assert.deepEqual(validateAuth({email:'',password:''}),{email:'Enter your email address.',password:'Enter your password.'});assert.deepEqual(validateAuth({email:'not-an-email',password:'secret'}),{email:'Enter a valid email address.'})});
test('workspace validation keeps the existing ten-character password rule',()=>{const errors=validateAuth({name:'',organizationName:'',email:'person@example.com',password:'short'},{register:true});assert.equal(errors.name,'Enter your name.');assert.equal(errors.organizationName,'Enter your organization name.');assert.equal(errors.password,'Use at least 10 characters.');assert.deepEqual(validateAuth({name:'Person',organizationName:'Acme',email:'person@example.com',password:'long-password'},{register:true}),{})});
