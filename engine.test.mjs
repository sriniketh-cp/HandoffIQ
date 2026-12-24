import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {audit,parse,encode,fields} from './dist/engine.mjs'
const sample=fs.readFileSync('dist/sample.csv','utf8')
const rows=parse(sample)
const records=JSON.parse(fs.readFileSync('dist/data.js','utf8').split('const cases=')[1])
const ref=[
 ['517','517','11:56','In transit','Carrier','517','11:56','Failed'],
 ['284','284','','Delivered','Carrier','284','11:54','Delivered'],
 ['639','639','11:57','Delayed','Transcript','693','11:58',''],
 ['462','462','11:50','In transit','Carrier','462','11:50','In transit'],
 ['','810','11:55','Out for delivery','Transcript','810','11:52',''],
 ['358','358','11:58','In transit','Carrier','358','11:59','Delivered'],
 ['762','','11:53','Delayed','Carrier','762','11:53','Delayed'],
 ['405','405','11:59','Delivered','Transcript','','11:55',''],
 ['927','927','11:51','Out for delivery','Carrier','927','11:51','Out for delivery'],
 ['136','136','11:54','Unknown','Carrier','136','11:54','In transit']]
ref.forEach(([requested,checked,checkTime,status,source,sourceOrder,event,sourceStatus],i)=>{
 const [ticket,,,a,b]=records[i]
 test(ticket+' paired policy',()=>{
 const x={...rows[0],ticket,requested,checked,checkTime,status,source,sourceOrder,event,sourceStatus,handoff:'11:59',recorded:event}
 assert.equal(audit(x).local,a);assert.equal(audit(x).full,b)
 assert.equal(audit({...x,visible:'12:00'}).local,b)
 })
})
test('six distinct outcomes',()=>assert.equal(new Set(rows.map(r=>audit(r).verdict)).size,6))
test('late records never revise a past verdict',()=>assert.equal(audit(rows[5]).full,null))
test('recorded after transfer',()=>assert.equal(audit({...rows[0],recorded:'11:59'}).corrected,null))
test('future visibility excluded',()=>assert.equal(audit({...rows[0],visible:'12:01'}).local,'ASK_ID'))
test('expiry inclusive',()=>assert.equal(audit({...rows[0],window:'5'}).full,'LOOKUP'))
test('unknown employee action',()=>assert.equal(audit({...rows[0],action:'Missing'}).verdict,'Insufficient evidence'))
test('bad chronology',()=>assert.throws(()=>audit({...rows[0],recorded:'11:51'})))
test('csv round trip',()=>assert.deepEqual(parse(encode([fields,...rows.map(x=>fields.map(k=>x[k]))])),rows))
test('invalid inputs rejected',()=>{for(const s of [sample.replace('M39','R71'),sample.replace('11:58','25:00'),sample.replace('M39','=3'),sample+'"',sample.replace('ASK_ID','GUESS')])assert.throws(()=>parse(s))})
