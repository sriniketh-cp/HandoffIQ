import {fields,statuses,actions,parse,encode,audit,display} from './engine.mjs'
const $=id=>document.getElementById(id)
const examples=parse(await (await fetch('./sample.csv')).text())
const controls={}
let list=[]
function group(parent,items){
 for(const [key,title,choices] of items){
  const label=document.createElement('label')
  label.textContent=title
  const el=document.createElement(Array.isArray(choices)?'select':'input')
  if(Array.isArray(choices))for(const v of choices)el.add(new Option(key==='action'&&v!=='Missing'?display(v):v,v))
  else if(choices)el.type='time'
  else el.maxLength=40
  controls[key]=el
  el.name=key
  label.append(el);$(parent).append(label)
 }
}
group('base',[['ticket','Ticket ID'],['handoff','Transfer',1],['decision','Decision',1],['window','Limit (min)',['5','10','15','30']]])
group('note',[['requested','Requested ID'],['checked','Checked ID'],['checkTime','Check time',1],['status','Check result',statuses]])
group('sourceFields',[['source','Source',['Transcript','Carrier','Unavailable']],['sourceOrder','Source order ID'],['event','Event time',1],['recorded','Recorded at',1],['visible','Visible from',1],['sourceStatus','Carrier result',statuses]])
group('employee',[['action','Action',actions]])
function get(){
 return Object.fromEntries(fields.map(k=>[k,controls[k].parentElement.hidden?'':controls[k].value.trim()]))
}
function load(x){
 for(const k of fields)controls[k].value=x[k]||(k==='sourceStatus'?'Unknown':'')
 draw()
}
function draw(){
 for(const k of ['sourceOrder','event','recorded','visible','sourceStatus'])controls[k].parentElement.hidden=controls.source.value==='Unavailable'||(k==='sourceStatus'&&controls.source.value!=='Carrier')
 const x=get()
 $('code').textContent=x.ticket
 try{
  const r=audit(x)
  const color=r.verdict.startsWith('Insufficient')?'unknown':r.verdict==='Potential rework'?'':r.verdict.startsWith('Incorrect')||r.verdict.endsWith('missed')?'risk':'good'
  const block=(title,a,why)=>'<div class="answer"><small>'+title+'</small><b>'+(a?display(a):'Cannot evaluate')+'</b><p>'+why+'</p></div>'
  $('out').innerHTML='<div class="signal '+color+'"><h2>'+r.verdict+'</h2><p>'+r.alignment+'</p></div>'+block('With evidence visible to the employee',r.local,r.why)+block('With the record at decision time',r.full,r.basis)+block('If corrected at transfer',r.corrected,r.attribution)
 }catch(e){$('out').textContent=e.message}
}
function refresh(){
 const counts=new Map()
 const table=document.createElement('table')
 table.innerHTML='<thead><tr><th>Ticket</th><th>Verdict</th><th>Visible policy</th><th>Decision record</th><th>Employee action</th></tr></thead>'
 for(const x of list){
  const r=audit(x)
  counts.set(r.verdict,(counts.get(r.verdict)||0)+1)
  const row=table.insertRow(),btn=document.createElement('button')
  btn.textContent=x.ticket
  btn.onclick=()=>{load(x);window.scrollTo(0,0)}
  row.insertCell().append(btn)
  for(const v of [r.verdict,display(r.local),r.full?display(r.full):'Unknown',x.action==='Missing'?'Missing':display(x.action)])row.insertCell().textContent=v
 }
 $('totals').replaceChildren()
 for(const [k,n] of counts){
  const s=document.createElement('span');s.className='pill';s.textContent=k+' · '+n;$('totals').append(s)
 }
 $('table').replaceChildren(list.length?table:'Add a ticket or load the six fictional examples. Select a ticket to review its inputs.')
 $('download').disabled=$('clear').disabled=!list.length
}
function replace(rows){
 if(list.length&&!confirm('Replace the current review list?'))return
 list=rows;refresh();$('error').textContent=''
 if(rows.length)$('batch').scrollIntoView()
}
$('entry').oninput=draw
$('entry').onsubmit=e=>{
 e.preventDefault()
 const x=get()
 try{
  audit(x)
  const i=list.findIndex(y=>y.ticket===x.ticket)
  if(i>=0){if(!confirm('Update this ticket in the review list?'))return;list[i]=x}
  else if(list.length<1000)list.push(x)
  else throw Error('Maximum 1,000 tickets')
  refresh();$('error').textContent='';$('batch').scrollIntoView()
 }catch(err){$('error').textContent=err.message;window.scrollTo(0,0)}
}
$('reset').onclick=()=>load(examples[0])
$('demo').onclick=()=>replace([...examples])
$('clear').onclick=()=>replace([])
$('upload').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{if(f.size>1000000)throw Error('Maximum file size is 1 MB.');replace(parse(await f.text()))}
 catch(err){$('error').textContent=err.message}
 e.target.value=''
}
$('download').onclick=()=>{
 const rows=list.map(x=>({...x,...audit(x)}))
 const keys=Object.keys(rows[0])
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([encode([keys,...rows.map(x=>keys.map(k=>x[k]))])],{type:'text/csv'}))
 a.download='handoff-audits.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
load(examples[0]);refresh()
