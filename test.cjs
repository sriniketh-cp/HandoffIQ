const fs=require('fs'),assert=require('node:assert/strict')
eval(fs.readFileSync('dist/data.js','utf8')+'\n'+fs.readFileSync('dist/app.js','utf8').trim().slice(0,-8)+`
cases.forEach((c,i)=>{
assert.equal(decide(records[i]),c[3])
assert.equal(decide(records[i][4]),c[4])
for(const view of Object.keys(views))for(const action of Object.keys(actions)){
state[i]={action,view}
let r=audit(i)
assert.equal(r.type===4,view==='absent'||action==='missing')
assert.equal(r.local,view==='both'?c[4]:c[3])
}})
state[4]={view:'note',action:'ASK_ID'}
assert.equal(audit(4).type,0)
state[7]={view:'both',action:'ASK_ID'}
assert.equal(audit(7).type,1)
console.log('20 reference decisions and 210 combinations passed')`)
