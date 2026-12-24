export const statuses=['In transit','Out for delivery','Delivered','Delayed','Failed','Unknown']
export const actions=['ASK_ID','LOOKUP',...statuses.slice(0,4),'Missing']
export const fields=['ticket','handoff','decision','window','requested','checked','checkTime','status','source','sourceOrder','event','recorded','visible','sourceStatus','action']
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
 for(const k of fields)if(typeof x[k]!=='string')fail('Missing field '+k)
 for(const k of ['ticket','requested','checked','sourceOrder']){
  if((x[k]||k==='ticket')&&!/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(x[k]))fail('Invalid '+k+' ID')
 }
 if(!['5','10','15','30'].includes(x.window))fail('Choose a supported validity window')
 if(!actions.includes(x.action)||!statuses.includes(x.status)||!['Transcript','Carrier','Unavailable'].includes(x.source))fail('Unknown action, status or source')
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
 const eligible=known&&x.recorded<=x.handoff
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
 let attribution=!known?'No usable source at decision time.':!eligible?'Source recorded after transfer. Exclude from handoff attribution.':seen?'Source visible by decision time.':local===full?'Including this source would leave the recommendation unchanged.':'Including this source at transfer would change the recommended decision.'
 if(actual==='Missing')attribution+=' Employee action missing.'
 return {policy:'Delivery v1 / '+x.window+' min',verdict,alignment,local,why,full,basis,corrected,attribution}
}
export function encode(rows){
 return rows.map(r=>r.map(value=>{
 let s=String(value??'')
 if(/^[\s]*[=+@-]/.test(s))s="'"+s
 return '"'+s.replaceAll('"','""')+'"'
 }).join(',')).join('\r\n')
}
export function parse(csv){
 if(csv.length>1000000)throw Error('Maximum file size is 1 MB.')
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
 if(!fields.every(k=>head.includes(k)))throw Error('Use the column names in the sample CSV.')
 const ids=new Set()
 return lines.map((r,i)=>{
  try{
   if(r.length!==head.length)throw Error('Wrong column count')
   const x=Object.fromEntries(head.map((k,j)=>[k,r[j]]))
   validate(x)
   if(ids.has(x.ticket))throw Error('Duplicate ticket ID')
   ids.add(x.ticket)
   return x
  }catch(e){throw Error('Record '+(i+1)+' · '+e.message)}
 })
}
