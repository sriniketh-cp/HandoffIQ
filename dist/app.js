const types=[
 ['Potential rework','Potentially avoidable rework','↻','#995300','#fff4de'],
 ['Necessary checks','Necessary verification','✓','#185eb4','#eaf2ff'],
 ['Verification gaps','Verification gap','!','#b63248','#ffebee'],
 ['Correct reuse','Correct reuse','✓','#007965','#dcf7ee'],
 ['Unverified','Insufficient evidence','?','#575a80','#eeeffa']]
const actions={ASK_ID:'Ask for order ID',LOOKUP:'Check carrier again','In transit':'Reuse · In transit',Delivered:'Reuse · Delivered',Delayed:'Reuse · Delayed','Out for delivery':'Reuse · Out for delivery',missing:'Activity log unavailable'}
const records=[
 [517,517,4,'In transit',[517,517,4,null]],
 [284,284,null,'Delivered',[284,284,6,'Delivered']],
 [639,639,3,'Delayed',[693,639,3,'Delayed']],
 [462,462,10,'In transit',[462,462,10,'In transit']],
 [null,810,5,'Out for delivery',[810,810,5,'Out for delivery']],
 [358,358,2,'In transit',[358,358,1,'Delivered']],
 [762,null,7,'Delayed',[762,762,7,'Delayed']],
 [405,405,1,'Delivered',[null,405,1,'Delivered']],
 [927,927,9,'Out for delivery',[927,927,9,'Out for delivery']],
 [136,136,6,null,[136,136,6,'In transit']]]
function decide([target,id,age,status]){
 if(!target)return 'ASK_ID'
 return id===target&&age!==null&&age>=0&&age<10&&status?status:'LOOKUP'
}
const defaults=cases.map((c,i)=>({action:i===7?'ASK_ID':i===9?'missing':c[3],view:'note'}))
let state=structuredClone(defaults),current=4,filter=-1
function audit(i){
 const [code,note,source,,,reason]=cases[i],{action,view}=state[i],full=records[i][4],expected=decide(full),local=decide(view==='both'?full:records[i])
 const unknown=action==='missing'||view==='absent'
 const correct=action===expected
 const type=unknown?4:correct?(['ASK_ID','LOOKUP'].includes(action)?1:3):
 action==='ASK_ID'||(action==='LOOKUP'&&expected!=='ASK_ID')?0:2
 const why=[
 'The note reports success. The 11:56 check timed out.',
 'The carrier recorded a successful check six minutes ago. The handoff omits its time.',
 'The customer corrected the order to 693. The saved check covers 639.',
 'The check is exactly ten minutes old. The policy requires a fresh lookup.',
 'The customer already gave order 810. The note drops that request but retains a valid check for 810.',
 'The 11:59 result supersedes the 11:58 status for order 358.',
 'The carrier confirms the checked order was 762. The note omits that identifier.',
 'The customer mentions two orders without choosing one. The note assumes 405.',
 'The matching check is nine minutes old and still valid.',
 'The carrier confirms a successful check six minutes ago. The note omits the outcome.'][i]
 let explanation=unknown?[view==='absent'?'The source record is unavailable. The handoff cannot be independently verified.':'',action==='missing'?'No employee action was recorded.':''].join(' ').trim():why+' '+(correct?'The simulated action matches the source-backed decision.':type===0?'The full record supports a simpler next step.':expected==='ASK_ID'?'Confirm the order before proceeding.':expected==='LOOKUP'?'A new carrier check is required.':'Verify the latest status before replying.')
 return {type,explanation,local,expected:view==='absent'?null:expected,alignment:action==='missing'?'Unknown':action===local?'Matches visible evidence':'Differs from visible evidence'}
}
const $=id=>document.getElementById(id)
const theme=k=>'--c:'+types[k][3]+';--bg:'+types[k][4]
const options=(obj,val)=>Object.entries(obj).map(([v,n])=>'<option '+(v===val?'selected':'')+' value="'+v+'">'+n+'</option>').join('')
const labels=['Carrier timeout','Missing timestamp','Order corrected','Expired check','Missing order ID','Newer status','Missing check ID','Two possible orders','Recent check','Missing outcome']
const views={note:'Handoff note only',both:'Note + source record',absent:'Note only · source lost'}
function filterBy(k){filter=k===filter?-1:k;if(filter>=0)current=cases.findIndex((_,i)=>audit(i).type===filter);render()}
function change(field,val){state[current][field]=val;filter=-1;render();$(field).focus({preventScroll:true})}
function resetCase(){state[current]={...defaults[current]};filter=-1;render()}
function render(){
 const results=cases.map((_,i)=>audit(i))
 $('metrics').innerHTML=types.map(([short,,icon],k)=>{
 const n=results.filter(r=>r.type===k).length
 return `<button class=metric style="${theme(k)}" aria-pressed="${filter===k}" ${n?'':'disabled'} onclick="filterBy(${k})"><i>${icon}</i><b>${n}</b>${short}</button>`}).join('')
 $('count').textContent=results.filter(r=>filter<0||r.type===filter).length
 $('list').innerHTML=[4,7,0,1,2,3,5,6,8,9].map(i=>{
 const k=results[i].type
 return filter>=0&&filter!==k?'':`<button class=ticket aria-current="${current===i}" onclick="current=${i};render()" style="${theme(k)}"><span class=code>${cases[i][0]}</span>${labels[i]}<i class=push title="${types[k][1]}">${types[k][2]}</i></button>`}).join('')
 const i=current,[code,note,source]=cases[i],r=results[i],k=r.type,{view,action}=state[i]
 const event=(icon,name,body)=>`<div class=event><i><svg width=18 height=18 viewBox="0 0 24 24" fill=none stroke=currentColor stroke-width="1.7" stroke-linejoin=round><path d="${icon}"/></svg></i><h3>${name}</h3><p>${body}</p></div>`
 $('detail').innerHTML=`<div class="heading row"><span class="tag code">${code}</span><h2>${labels[i]}</h2><button class="link push" onclick="resetCase()">Reset case</button></div>
 <div class=body><div role=status class=verdict style="${theme(k)}"><div class=symbol>${types[k][2]}</div><div><h3>${k===2?(r.expected==='ASK_ID'||r.expected==='LOOKUP'?'Required verification skipped':'Incorrect status reused'):types[k][1]}</h3><p>${r.explanation}</p></div></div>
 <div class=split><div><h3 class=sub>Evidence trail</h3>
 ${event('M5 3h14v18H5zM8 8h8M8 12h8M8 16h5','AI handoff note',note)}
 ${event('M3 4h18v13H9l-6 4zM7 9h10M7 13h6',source.split(':')[0],view==='absent'?'Record unavailable':source.slice(source.indexOf(':')+2)+'<br><small>'+(view==='note'?'Visible to auditor only':'Visible to employee and auditor')+'</small>')}
 ${event('M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21v-2a8 6 0 0 1 16 0v2z','Employee action',actions[action]+'<br><small>'+r.alignment+'</small>')}</div>
 <div class=box><h3>Simulate a handoff</h3><label for=view>Evidence available to employee</label><select id=view onchange="change('view',this.value)">${options(views,view)}</select>
 <label for=action>Employee action</label><select id=action onchange="change('action',this.value)">${options(actions,action)}</select>
 <div class=compare><div><small>Policy with visible evidence</small><br><b>${actions[r.local]}</b></div><div><small>Policy with source record</small><br><b>${actions[r.expected]||'Unknown'}</b></div></div></div></div></div>`
}
function downloadCSV(){
 const rows=[['Synthetic ticket','Policy','Employee evidence','Simulated action','Visible policy','Source policy','Alignment','Verdict','Explanation'],...cases.map(([id],i)=>{const r=audit(i);return [id,'1.0',views[state[i].view],actions[state[i].action],actions[r.local],actions[r.expected]||'Unknown',r.alignment,types[r.type][1],r.explanation]})]
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.map(row=>row.map(x=>'"'+x.replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv'}));a.download='HandoffIQ-simulation.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
render()
