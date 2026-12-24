const fs=require('fs'),assert=require('node:assert/strict')
const el={},document={querySelector:()=>({}),getElementById:id=>el[id]??={value:'M39',setAttribute(){},focus(){}}},location={hash:'#research'},history={replaceState(){}},window={scrollTo(){}}
document.getElementById('lab').hidden=true
eval(['data','app','results','lab'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n;')+`
assert.equal(resultsLab.length,180)
assert.equal(resultsLab.filter(x=>x.note.startsWith('User confirmed')).length,5)
for(const e of [1,2]){
for(const strict of [true,false]){
 $('strict').checked=strict
 studyChange(e)
 const n=(e===1?20:10)-Number(strict)
 assert.equal(($('summaryLab').innerHTML.match(/<tr>/g)||[]).length,e===2?8:4)
 assert($('summaryLab').innerHTML.includes((e===1?n:2)+' / '+n))
 for(const r of resultsLab.filter(x=>x.study===e)){
 $('ticketsLab').value=r.ticket;inspectLab()
 assert($('responsesLab').innerHTML.includes(r.reason))
 }
}}
openAuditCase();assert.equal(cases[current][0],$('ticketsLab').value)
console.log('Lab views passed')`)
