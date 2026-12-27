import {rounds,overlap} from '../../src/core/engine.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
function row(slug,ids){
 return {week_start:'w',methodology_version:'v',question:{slug},entities:ids.map(id=>({id})),cells_4w:{from_week:'s',to_week:'w',cells:ids.map(entity_id=>({entity_id,model_id:'m',mentions:2,trials:4}))}}
}
const a=row('a',['X','Y']),b=row('b',['X','Z'])
test('sole bridge',()=>{const p=rounds([a,b]);assert.equal(p.length,1);assert.equal(p[0].id,'X');assert.equal(p[0].union,3)})
test('weak evidence excluded',()=>assert.equal(rounds([a,b],3).length,0))
test('disjoint',()=>assert.equal(rounds([a,row('c',['Z'])]).length,0))
test('zero trials',()=>{const c=row('c',['X']);Object.assign(c.cells_4w.cells[0],{trials:0,mentions:0});assert.equal(rounds([a,c]).length,0)})
test('duplicate cell',()=>{const c=row('c',['X']);c.cells_4w.cells.push(c.cells_4w.cells[0]);assert.throws(()=>rounds([a,c]))})
test('week',()=>assert.throws(()=>rounds([a,{...b,week_start:'u'}])))
test('duplicate question',()=>assert.throws(()=>rounds([a,a])))
test('copy',()=>assert.deepEqual(overlap('오늘, 한 권! 오늘','오늘. 한 문장'),{same:['오늘','한'],total:4}))
test('empty',()=>assert.equal(overlap('','오늘'),null))
