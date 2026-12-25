import {decide,timeline,fields,statuses,actions,parse,filterQueue,queueCSV,audit,display} from './engine.mjs'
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
group('sourceFields',[['source','Source',['Transcript','Carrier','Unavailable']],['transferAccess','Could the sender share it at transfer?',['Unknown','Yes','No']],['sourceOrder','Source order ID'],['event','Event time',1],['recorded','Recorded at',1],['visible','Visible from',1],['sourceStatus','Carrier result',statuses]])
group('employee',[['action','Action',actions]])
function get(){
 return Object.fromEntries(fields.map(k=>[k,controls[k].parentElement.hidden?(k==='transferAccess'?'Unknown':''):controls[k].value.trim()]))
}
function load(x){
 for(const k of fields)controls[k].value=x[k]||(k==='sourceStatus'?'Unknown':'')
 draw()
}
function showReplay(x,r){
 const area=$('path')
 for(const b of document.querySelectorAll('[data-time]')){
  const preset=scenario(b.dataset.time)
  b.setAttribute('aria-pressed',String(fields.every(k=>preset[k]===x[k])))
 }
 $('compare').hidden=!r
 area.textContent=''
 $('split').textContent=''
 $('switch').disabled=!r?.corrected
 $('switch').setAttribute('aria-pressed','false')
 $('switch').textContent='Replay corrected note'
 $('stamp').textContent=r?x.ticket+' · '+r.policy:'Check inputs'
 if(!r){
  $('explain').textContent='Resolve the input error below to replay this case.'
  $('explain').dataset.flag='hold'
  return
 }
 for(const step of timeline(x)){
  const b=document.createElement('button')
  for(const [tag,value] of [['time',step.time],['b',step.label],['small',step.fact]]){
   const el=document.createElement(tag)
   el.textContent=value
   b.append(el)
  }
  if(step.key==='recorded'||step.key==='requested')b.className='focus'
  b.onclick=()=>controls[step.key].focus()
  area.append(b)
 }
 function card(name,result,detail){
  const el=document.createElement('article')
  for(const [tag,value] of [['small',name],['b',result],['p',detail]]){
   const item=document.createElement(tag)
   item.textContent=value
   el.append(item)
  }
  $('split').append(el)
 }
 const noteReason=decide(x.requested,x.checked,x.checkTime,x.status,x.decision,Number(x.window))[1]
 const change=r.noteAction!==r.corrected
 const share=r.corrected?'Shareable':!r.full?'Unconfirmed':x.recorded>x.handoff?'Too late':x.transferAccess==='No'?'Restricted':'Access unknown'
 const blocked=!r.full?r.basis:x.recorded>x.handoff?
  'The source was recorded at '+x.recorded+', after the '+x.handoff+' transfer.':
  x.transferAccess==='No'?'The sender could not share this record.':'We cannot confirm whether the sender could share this record.'
 card('Employee view',display(r.local),r.why)
 card('Source at decision',r.full?display(r.full):'Insufficient evidence',r.basis)
 card('Sender at transfer',share,r.corrected?r.attribution:blocked)
 const btn=$('switch')
 $('before').textContent=display(r.noteAction)
 $('reason').textContent=noteReason
 function render(active){
  btn.setAttribute('aria-pressed',String(active))
  btn.textContent=!r.corrected?'Replay unavailable':active?'Show original note':'Replay corrected note →'
  $('afterCard').className=!r.corrected?'hold':active?'active':''
  $('mode').textContent=active?'Corrected note · simulation':'Corrected note'
  $('after').textContent=!r.corrected?(!r.full?'Insufficient evidence':share):active?display(r.corrected):'Ready to replay'
  $('basis').textContent=!r.corrected?blocked:active?r.basis:
   x.source==='Transcript'?(x.sourceOrder?'Try including the customer’s request for order '+x.sourceOrder+'.':'Try marking the requested order as unclear.'):'Try replacing the check with the carrier record.'
  $('explain').dataset.flag=r.corrected?'ready':'hold'
  const alignment=x.action==='Missing'?'The employee’s action is unknown.':x.action===r.local?'The employee followed the rule with the information they had.':'The recorded action differs from the rule for the information available.'
  const outcome=active?(change?'The corrected note changes the next step. ':'The next step stays the same. '):''
  $('explain').textContent=outcome+alignment
 }
 render(false)
 btn.onclick=()=>render(btn.getAttribute('aria-pressed')!=='true')
}
function draw(){
 for(const k of ['transferAccess','sourceOrder','event','recorded','visible','sourceStatus'])controls[k].parentElement.hidden=controls.source.value==='Unavailable'||(k==='sourceStatus'&&controls.source.value!=='Carrier')
 const x=get()
 $('code').textContent=x.ticket
 try{
  const r=audit(x)
  showReplay(x,r)
  const color=r.alignment==='Unknown'?'unknown':r.local===x.action?'good':''
  const block=(title,a,why)=>'<div class="answer"><small>'+title+'</small><b>'+(a?display(a):'Cannot evaluate')+'</b><p>'+why+'</p></div>'
  $('out').innerHTML='<div class="signal '+color+'"><small>Recorded action vs visible policy</small><h2>'+r.alignment+'</h2></div>'+
   block('Employee could see',r.local,r.why)+
   block('Source at decision time',r.full,r.basis)+
   '<div class="answer"><small>Handoff review</small><b>'+r.review+'</b><p>'+r.attribution+'</p></div>'+
   (r.corrected?block('If shared at transfer',r.corrected,'Same policy and decision time. This is a simulation.'):'')
 }catch(e){showReplay(x,null);$('out').textContent=e.message}
}
let selected=''
let filtered=[]
const categories=[
 ['','All tickets'],
 ['review','Review handoff'],
 ['unknown','Missing evidence'],
 ['blocked','Late or restricted'],
 ['other','Visible or unchanged']
]
function resetFilters(){
 selected=''
 $('query').value=''
 $('align').value=''
 refresh()
}
function refresh(){
 const evaluated=list.map(x=>({x,r:audit(x)}))
 const options={category:selected,query:$('query').value,alignment:$('align').value}
 filtered=filterQueue(evaluated,options)
 $('totals').textContent=''
 for(const [key,title] of categories){
  const button=document.createElement('button')
  const count=document.createElement('b')
  count.textContent=filterQueue(evaluated,{category:key}).length
  button.textContent=title
  const cue=document.createElement('span')
  cue.className='cue'
  cue.textContent=key===selected?'✓ Selected':'Filter →'
  cue.setAttribute('aria-hidden','true')
  button.setAttribute('aria-label',title+', '+count.textContent+(count.textContent==='1'?' ticket':' tickets'))
  button.setAttribute('aria-controls','table')
  button.append(count,cue)
  button.setAttribute('aria-pressed',String(key===selected))
  button.onclick=()=>{
   selected=key
   refresh()
   $('totals').children[categories.findIndex(c=>c[0]===key)].focus()
  }
  $('totals').append(button)
 }
 $('count').textContent=categories.find(c=>c[0]===selected)[1]+' · '+filtered.length+' of '+list.length+' tickets'
 const table=document.createElement('table')
 table.innerHTML='<thead><tr><th>Ticket</th><th>Handoff review</th><th>Action alignment</th><th>Visible policy</th><th>Decision record</th><th>Employee action</th></tr></thead>'
 for(const {x,r} of filtered){
  const row=table.insertRow(),btn=document.createElement('button')
  btn.textContent=x.ticket
  btn.onclick=()=>{load(x);$('replay').scrollIntoView()}
  row.insertCell().append(btn)
  for(const v of [r.review,r.alignment,display(r.local),r.full?display(r.full):'Unknown',x.action==='Missing'?'Missing':display(x.action)])row.insertCell().textContent=v
 }
 $('table').textContent=''
 $('table').append(filtered.length?table:list.length?'No tickets match. Try resetting filters.':'Add a ticket or load the six fictional examples.')
 $('download').disabled=!filtered.length
 $('clear').disabled=!list.length
}
$('query').oninput=refresh
$('align').onchange=refresh
$('all').onclick=resetFilters
function replace(rows){
 if(list.length&&!confirm('Replace the current review list?'))return
 list=rows;resetFilters();$('error').textContent=''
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
  resetFilters();$('error').textContent='';$('batch').scrollIntoView()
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
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([queueCSV(filtered)],{type:'text/csv'}))
 a.download='handoff-audits.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function scenario(recorded){
 return {...examples[0],recorded,transferAccess:recorded>'11:58'?'Unknown':'Yes'}
}
load(examples[0]);refresh()

for(const button of document.querySelectorAll('[data-time]')){
 button.onclick=()=>{
  load(scenario(button.dataset.time))
  $('replay').scrollIntoView({block:'nearest'})
 }
}
