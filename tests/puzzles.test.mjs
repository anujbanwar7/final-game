import test from 'node:test';
import assert from 'node:assert/strict';
import {puzzles,checkPuzzle} from '../dist/puzzles.js';
for(const [index,puzzle] of puzzles.entries())test('Level '+(index+1)+' accepts repair and rejects bug',()=>{
 assert.equal(checkPuzzle(index,puzzle.code).ok,false);
 assert.equal(checkPuzzle(index,puzzle.solution).ok,true);
 assert.equal(checkPuzzle(index,puzzle.solution+'\n// fixed').ok,true);
 assert.equal(checkPuzzle(index,'').ok,false);
});
test('alternate loop endpoint',()=>assert.equal(checkPuzzle(4,puzzles[4].solution.replace('i < 5','i <= 4')).ok,true));
test('invalid puzzle',()=>assert.equal(checkPuzzle(5,'x').ok,false));
