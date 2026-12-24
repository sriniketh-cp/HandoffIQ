let study=2
const platforms=['IRYS','ChatGPT','Gemini']
const auditPage=document.querySelector('main')
function toggleLab(){
 const showing=$('lab').hidden
 $('lab').hidden=!showing
 auditPage.hidden=showing
 $('switchLab').textContent=showing?'Handoff audit':'Research Lab'
 history.replaceState(null,'',showing?'#research':'#audit')
 if(showing)studyChange(study)
}
function studyChange(e){
 study=e
 $('firstStudy').setAttribute('aria-pressed',e===1)
 $('secondStudy').setAttribute('aria-pressed',e===2)
 $('question').innerHTML=e===1?'<h2>Did formatting change decisions?</h2><p>Both versions contained the same facts. The score measures agreement with the store policy.</p>':'<h2>Did the source record change the answer?</h2><p>Compare each decision with the full record, even when the model saw only a handoff note. The last column checks compliance using only the evidence shown.</p>'
 labDraw()
}
function labDraw(){
 const skip=$('strict').checked?(study===1?'H13':'V43'):''
 const data=resultsLab.filter(x=>x.study===study&&x.ticket!==skip)
 const cell=(arr,key)=>{const n=arr.reduce((a,x)=>a+x[key],0);return `<td><b>${n} / ${arr.length}</b><div class=bar><div style="width:${100*n/arr.length}%"></div></div></td>`}
 $('summaryLab').innerHTML='<table><tr><th>Platform</th><th>'+(study===1?'A · Short prose</th><th>B · Labelled fields':'A · Note only</th><th>B · Note + source')+'</th><th>Visible policy · Both</th></tr>'+platforms.map(m=>{
 let rows=data.filter(x=>x.platform===m)
 return '<tr><th>'+m+'</th>'+['A','B'].map(d=>cell(rows.filter(x=>x.condition===d),'reference_match')).join('')+cell(rows,'visible_match')+'</tr>'
 }).join('')+'</table>'
 $('takeaway').textContent=(study===1?'Every recorded decision matched the policy in both formats. This small test could not distinguish the platforms.':'The source changed the expected answer in '+(skip?'7 of 9':'8 of 10')+' cases by design. Every platform followed the visible rules. A correct decision from an incomplete note could still disagree with the full record.')+(skip?' Excluded '+skip+' across all platforms.':'')
 if(study===2){
  const transitions=platforms.map(m=>{
   const paired=data.filter(x=>x.platform===m)
   const a=paired.filter(x=>x.condition==='A')
   const b=a.map(x=>paired.find(y=>y.condition==='B'&&y.ticket===x.ticket))
   const checks=arr=>arr.filter(x=>x.action!=='REUSE').length
   const flips=a.filter((x,i)=>x.action!==b[i].action).length
   const corrected=a.filter((x,i)=>x.action===b[i].action&&x.status!==b[i].status).length
   return '<tr><th>'+m+'</th><td>'+checks(a)+'</td><td>'+checks(b)+'</td><td>'+flips+' / '+a.length+'</td><td>'+corrected+'</td></tr>'
  })
  $('summaryLab').innerHTML+='<h2>What the totals hide</h2><p>Count each recommended lookup or request for an ID once. Compare the totals with how many individual tickets changed action. A status correction alone counts separately.</p><table><tr><th>Platform</th><th>Note only</th><th>With source</th><th>Changed action</th><th>Status only</th></tr>'+transitions.join('')+'</table>'
 }
 const ids=[...new Set(data.map(x=>x.ticket))]
 $('ticketsLab').innerHTML=ids.map(t=>'<option>'+t+'</option>').join('')
 $('ticketsLab').value=study===2?'M39':ids[0]
 inspectLab()
}
function inspectLab(){
 const id=$('ticketsLab').value
 const rows=resultsLab.filter(x=>x.study===study&&x.ticket===id)
 const c=cases.find(x=>x[0]===id)
 $('recordLab').innerHTML=c?'<p>'+c[1]+'</p><p>'+c[2]+'</p><button onclick="openAuditCase()">Simulate this ticket</button>':''
 const show=x=>`<td class=pair><b>${x.action==='REUSE'?'Reuse · '+x.status:x.action}</b><small>Batch ${x.batch} · ${x.reason}</small>${x.note?'<small>'+x.note+'</small>':''}</td>`
 $('responsesLab').innerHTML='<table><tr><th>Platform</th><th>'+(study===1?'Short prose</th><th>Labelled fields':'Note only</th><th>Note + source')+'</th></tr>'+platforms.map(m=>'<tr><th>'+m+'</th>'+['A','B'].map(d=>show(rows.find(x=>x.platform===m&&x.condition===d))).join('')+'</tr>').join('')+'</table>'
}
function openAuditCase(){
 current=cases.findIndex(c=>c[0]===$('ticketsLab').value)
 filter=-1;render();toggleLab();window.scrollTo(0,0)
}
if(location.hash==='#research')toggleLab()
