export const statuses=['In transit','Out for delivery','Delivered','Delayed','Failed','Unknown']
export const actions=['ASK_ID','LOOKUP',...statuses.slice(0,4),'Missing']
const legacy=['ticket','handoff','decision','window','requested','checked','checkTime','status','source','sourceOrder','event','recorded','visible','sourceStatus','action']
export const fields=[...legacy,'transferAccess']
export const minute=s=>Number(s.slice(0,2))*60+Number(s.slice(3))
const label={ASK_ID:'Ask for ID',LOOKUP:'New lookup'}
export const display=a=>label[a]||('Reuse · '+a)
export function decide(target,id,time,status,now,limit){
 const age=time?minute(now)-minute(time):null
 if(!target)return ['ASK_ID','The requested order is unclear.']
 if(!id||target!==id)return ['LOOKUP','The check cannot be matched to the requested order.']
 if(!statuses.slice(0,4).includes(status))return ['LOOKUP','No successful tracking result is available.']
 if(age===null||age<0)return ['LOOKUP','The age of the check cannot be verified.']
 if(age>=limit)return ['LOOKUP',age+' min old. Reuse requires less than '+limit+' min.']
 return [status,'Matching order and successful check, '+age+' min old.']
}
export function validate(x){
 const fail=m=>{throw Error(m)}
 for(const k of legacy)if(typeof x[k]!=='string')fail('Missing field '+k)
 for(const k of ['ticket','requested','checked','sourceOrder']){
  if((x[k]||k==='ticket')&&!/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(x[k]))fail('Invalid '+k+' ID')
 }
 if(!['5','10','15','30'].includes(x.window))fail('Choose a supported validity window')
 if(!actions.includes(x.action)||!statuses.includes(x.status)||!['Transcript','Carrier','Unavailable'].includes(x.source))fail('Unknown action, status or source')
 const access=x.transferAccess??"Unknown"
 if(!['Unknown','Yes','No'].includes(access))fail('Transfer access must be Yes, No or Unknown')
 if(access==='Yes'&&(x.source==='Unavailable'||x.recorded>x.handoff))fail('Transfer access requires a source recorded by transfer')
 const has=x.source!=='Unavailable'
 if(x.source==='Carrier'&&!statuses.includes(x.sourceStatus))fail('Choose a carrier outcome')
 for(const k of ['decision','handoff','checkTime',...(has?['recorded','visible','event']:[])]){
  if(!x[k]&&['visible','checkTime'].includes(k))continue
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(x[k]))fail('Use HH:MM for '+k)
 }
 if(x.handoff>x.decision||x.checkTime>x.handoff)fail('The note check must precede or coincide with transfer, and transfer with the decision.')
 if(has&&(x.event>x.recorded||(x.visible&&x.visible<x.recorded)))fail('The event must occur before or at recording, then become visible.')
}
export function audit(x){
 validate(x)
 const note=[x.requested,x.checked,x.checkTime,x.status]
 const revised=x.source==='Transcript'?[x.sourceOrder,...note.slice(1)]:[x.requested,x.sourceOrder,x.event,x.sourceStatus]
 const known=x.source!=='Unavailable'&&x.recorded<=x.decision
 const seen=known&&!!x.visible&&x.visible<=x.decision
 const eligible=known&&x.recorded<=x.handoff&&x.transferAccess==='Yes'
 const score=values=>decide(...values,x.decision,Number(x.window))
 const [local,why]=score(seen?revised:note)
 const [full,basis]=known?score(revised):[null,x.source==='Unavailable'?'The source is missing.':'The record arrived after the decision and was excluded.']
 const corrected=eligible?full:null
 const actual=x.action
 const alignment=actual==='Missing'?'Unknown':actual===local?'Matches visible evidence':'Differs from visible evidence'
 const extra=a=>a==='ASK_ID'||a==='LOOKUP'
 let verdict
 if(!full||actual==='Missing')verdict='Insufficient evidence'
 else if(actual===full)verdict=extra(full)?'Necessary verification':'Correct reuse'
 else if(extra(full))verdict='Required check missed'
 else if(extra(actual))verdict='Potential rework'
 else verdict='Incorrect status reused'
 // The comparison is about evidence, independently of the recorded action.
 const [noteAction]=score(note)
 let review
 if(!known) review='Insufficient source evidence'
 else if(x.recorded>x.handoff) review='Recorded after transfer'
 else if(x.transferAccess==='No') review='Unavailable to sender'
 else if(noteAction===full) review='Same recommendation'
 else if(!eligible) review='Sender access unknown'
 else if(seen) review='Visible by decision'
 else review='Review handoff'
 const attribution={
  'Insufficient source evidence':basis,
  'Recorded after transfer':'The record arrived too late to include in the handoff.',
  'Unavailable to sender':'The sender could not pass this record on.',
  'Same recommendation':'Adding the source would leave the next step unchanged.',
  'Sender access unknown':'The record existed. We do not know if the sender could share it.',
  'Visible by decision':'The employee already had access when deciding. Review how the source was displayed.',
  'Review handoff':'The sender could share the record. Including it would change the suggested next step. Check why it was omitted.'
 }[review]
 return {policy:'Delivery v1 / '+x.window+' min',verdict,alignment,local,why,full,basis,corrected,attribution,review,noteAction}
}
export function encode(rows){
 return rows.map(r=>r.map(value=>{
 let s=String(value??'')
 if(/^[\s]*[=+@-]/.test(s))s="'"+s
 return '"'+s.replace(/"/g,'""')+'"'
 }).join(',')).join('\r\n')
}
export function parse(csv){
 if(new TextEncoder().encode(csv).length>1000000)throw Error('Maximum file size is 1 MB.')
 const lines=[]
 let row=[],field='',quoted=false,closed=false
 const text=csv.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n'
 for(let i=0;i<text.length;i++){
  const c=text[i]
  if(quoted){
   if(c!=='"')field+=c
   else if(text[i+1]==='"'){field+='"';i++}
   else{quoted=false;closed=true}
  }else if(c===','||c==='\n'){
   row.push(field.trim());field='';closed=false
   if(row.length>fields.length)throw Error('Too many columns')
   if(c==='\n'){
    if(row.length>1||row[0])lines.push(row)
    row=[]
    if(lines.length>1001)throw Error('Maximum 1,000 tickets')
   }
  }else if(closed)throw Error('Unexpected text after quote')
  else if(c==='"'&&!field)quoted=true
  else if(c==='"')throw Error('Unexpected quote')
  else field+=c
 }
 if(quoted||lines.length<2)throw Error('Incomplete CSV or no data')
 const head=lines.shift()
 if(new Set(head).size!==head.length)throw Error('Duplicate column name')
 const unknown=head.findIndex(k=>!fields.includes(k))
 if(unknown>=0)throw Error('Unsupported column '+(unknown+1))
 if(!legacy.every(k=>head.includes(k)))throw Error('Use the column names in the sample CSV.')
 const ids=new Set()
 return lines.map((r,i)=>{
  try{
   if(r.length!==head.length)throw Error('Wrong column count')
   const x=Object.fromEntries(head.map((k,j)=>[k,r[j]]))
   x.transferAccess = x.transferAccess || "Unknown"
   validate(x)
   if(ids.has(x.ticket))throw Error('Duplicate ticket ID')
   ids.add(x.ticket)
   return x
  }catch(e){throw Error('Record '+(i+1)+' · '+e.message)}
 })
}

// Each step points to a field in the selected, manually supplied record.
export function timeline(x){
 validate(x)
 const events=[]
 function add(time,key,label,fact){
  if(time)events.push({time,key,label,fact})
 }
 if(x.source!=='Unavailable'){
  const fact=(x.sourceOrder?'Order '+x.sourceOrder:'Order unclear')+
   (x.source==='Carrier'?' · '+x.sourceStatus:'')
  add(x.event,'sourceOrder',x.source,fact)
  add(x.recorded,'recorded','Recorded',x.recorded>x.decision?'After decision':x.recorded>x.handoff?'After transfer':'By transfer')
 }
 add(x.checkTime,'checkTime','Note check',(x.checked||'ID missing')+' · '+x.status)
 add(x.handoff,'requested','Handoff',x.requested?'Target '+x.requested:'Target unclear')
 if(x.source!=='Unavailable')add(x.visible,'visible','Employee access',x.visible>x.decision?'After decision':'By decision')
 add(x.decision,'action','Employee step',x.action==='Missing'?'Unknown':display(x.action))
 return events.sort((a,b)=>a.time.localeCompare(b.time))
}

function reviewGroup(review){
 switch(review){
  case 'Review handoff': return 'review'
  case 'Insufficient source evidence':
  case 'Sender access unknown': return 'unknown'
  case 'Recorded after transfer':
  case 'Unavailable to sender': return 'blocked'
  case 'Same recommendation':
  case 'Visible by decision': return 'other'
  default: throw Error('Unexpected handoff assessment')
 }
}
export function filterQueue(rows,{category='',query='',alignment=''}={}){
 const term=query.trim().toLowerCase()
 return rows.filter(({x,r})=>
  (!category||reviewGroup(r.review)===category)&&
  (!alignment||r.alignment===alignment)&&
  x.ticket.toLowerCase().includes(term))
}
export function queueCSV(rows){
 if(!rows.length)throw Error('No rows to export')
 const data=rows.map(({x,r})=>{
  const {verdict,...result}=r
  return {...x,...result,sourceComparisonOnly:verdict}
 })
 const keys=Object.keys(data[0])
 return encode([keys,...data.map(row=>keys.map(key=>row[key]))])
}
