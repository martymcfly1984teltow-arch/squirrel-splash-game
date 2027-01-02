import test from 'node:test';
import assert from 'node:assert/strict';
import {renderingBudget} from '../dist/quality.js';

test('V36 · A stable 30 Hz display retains resolution and details, sustained overload still scales down',()=>{
 for(const compact of [false,true])for(const portrait of [false,true]){
   const auto=renderingBudget(compact,portrait);
   const full=auto.fine;
   for(let j=0;j<600;j++)auto.sample(1/30+Math.sin(j)*.00072);
   assert.equal(auto.budget,auto.ceiling);
   assert.equal(auto.fine,full);
   for(let j=0;j<180;j++)auto.sample(1/19);
   assert.ok(auto.budget<auto.ceiling)
 }
});

test('V36 · Battery saving and high detail have separate budgets on phones and larger devices',()=>{
 for(const compact of [false,true]){
   const eco=renderingBudget(compact,false,1),high=renderingBudget(compact,false,2);
   const normal=renderingBudget(compact);
   assert.ok(eco.ceiling<normal.ceiling&&normal.ceiling<high.ceiling);
   for(let i=0;i<600;i++){
     eco.sample(1/30);high.sample(1/18)
   }
   assert.equal(eco.budget,eco.ceiling);assert.equal(eco.fine,false);
   assert.equal(high.fine,true);assert.ok(high.budget<high.ceiling);
   assert.equal(normal.budget,normal.ceiling)
 }
});
