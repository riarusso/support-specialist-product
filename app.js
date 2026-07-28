const tickets = [
  {dept:'Customer Success',color:'#639b99',priority:'urgent',title:'Unable to update billing email',detail:'Account owner is locked out after a domain change.',requester:'Maya R. · Northstar Labs',id:'#4821',time:'8:31 AM',age:831},
  {dept:'Customer Success',color:'#639b99',priority:'high',title:'Enterprise onboarding follow-up',detail:'Implementation handoff is waiting on workspace access.',requester:'Jon Bell · Aster & Co.',id:'#4818',time:'7:54 AM',age:754},
  {dept:'Customer Success',color:'#639b99',priority:'normal',title:'Question about team permissions',detail:'Can admins limit visibility for a project group?',requester:'Celine Ward · Common Goods',id:'#4816',time:'7:22 AM',age:722},
  {dept:'Engineering',color:'#7589b8',priority:'urgent',title:'API returning 500 errors',detail:'Production requests failing for the /v2/reports endpoint.',requester:'System alert · API Monitor',id:'#4819',time:'8:07 AM',age:807},
  {dept:'Engineering',color:'#7589b8',priority:'high',title:'SSO login loop reported',detail:'Several users are redirected back to the sign-in screen.',requester:'Leo Park · Halyard',id:'#4815',time:'6:48 AM',age:648},
  {dept:'Engineering',color:'#7589b8',priority:'normal',title:'Feature request: export audit log',detail:'Customer is looking for a monthly CSV export.',requester:'Carson A. · Brightline',id:'#4809',time:'6:12 AM',age:612},
  {dept:'Billing',color:'#c79252',priority:'urgent',title:'Invoice charged twice for October',detail:'Duplicate transaction appears on the customer card.',requester:'Dana Meyers · Parallel',id:'#4820',time:'8:18 AM',age:818},
  {dept:'Billing',color:'#c79252',priority:'high',title:'Request for VAT invoice',detail:'Finance team needs a corrected invoice for Q3.',requester:'Elena V. · Onward Health',id:'#4813',time:'6:31 AM',age:631},
  {dept:'Product',color:'#ad7191',priority:'high',title:'Feedback on the new dashboard',detail:'A client shared notes from their weekly team review.',requester:'Ravi Shah · Daymark',id:'#4817',time:'7:40 AM',age:740},
  {dept:'IT & Security',color:'#737d87',priority:'urgent',title:'Security review request',detail:'Vendor assessment is due before contract renewal.',requester:'Nina J. · Risk team',id:'#4814',time:'7:01 AM',age:701},
  {dept:'IT & Security',color:'#737d87',priority:'normal',title:'Password reset link expired',detail:'The reset email arrives after its expiration window.',requester:'Marco T. · Acorn',id:'#4812',time:'6:21 AM',age:621}
];

const departments=[...new Set(tickets.map(ticket=>ticket.dept))];
const priorityOrder={urgent:3,high:2,normal:1};
const nav=document.querySelector('#departmentNav');
const queues=document.querySelector('#departmentQueues');
const template=document.querySelector('#ticketTemplate');
let selectedFilter='all'; let query=''; let collapsed=false;

function renderNav(){nav.innerHTML=departments.map(dept=>{const ticket=tickets.find(item=>item.dept===dept);return `<a class="department-link" href="#${dept.replaceAll(' ','-')}"><i style="background:${ticket.color}"></i>${dept}<b>${tickets.filter(item=>item.dept===dept).length}</b></a>`}).join('')}
function currentTickets(){const sort=document.querySelector('#sort').value;return tickets.filter(ticket=>(selectedFilter==='all'||ticket.priority===selectedFilter)&&(`${ticket.title} ${ticket.detail} ${ticket.requester} ${ticket.dept}`).toLowerCase().includes(query)).sort((a,b)=>sort==='priority'?priorityOrder[b.priority]-priorityOrder[a.priority]:sort==='newest'?b.age-a.age:a.age-b.age)}
function showToast(message){const toast=document.querySelector('#toast');toast.textContent=message;toast.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toast.classList.remove('show'),3600)}
function notifyRequester(ticket){ticket.notified=true;showToast(`Resolution email sent to ${ticket.requester.split(' · ')[0]} for ${ticket.id}.`);render()}
function updateUrgent(){document.querySelector('#urgentCount').textContent=tickets.filter(ticket=>ticket.priority==='urgent'&&!ticket.fulfilled).length}
function render(){
  const shown=currentTickets(); const groups=departments.filter(dept=>shown.some(ticket=>ticket.dept===dept)); queues.innerHTML='';
  groups.forEach(dept=>{
    const data=shown.filter(ticket=>ticket.dept===dept); const original=tickets.find(ticket=>ticket.dept===dept); const urgent=data.filter(ticket=>ticket.priority==='urgent'&&!ticket.fulfilled).length;
    const section=document.createElement('section'); section.className=`department-group ${collapsed?'closed':''}`; section.id=dept.replaceAll(' ','-');
    section.innerHTML=`<button class="group-head"><i class="group-dot" style="background:${original.color}"></i><h3>${dept}</h3><p>${urgent?`Includes urgent ticket${urgent>1?'s':''}`:''}</p><span class="group-count">${data.length} ticket${data.length!==1?'s':''}</span><span class="chevron">⌃</span></button><div class="tickets"></div>`;
    section.querySelector('.group-head').onclick=()=>section.classList.toggle('closed'); const area=section.querySelector('.tickets');
    data.forEach(ticket=>{const fragment=template.content.cloneNode(true); const card=fragment.querySelector('.ticket'); if(ticket.fulfilled)card.classList.add('done'); card.dataset.id=ticket.id; fragment.querySelector('.priority').classList.add(ticket.priority); fragment.querySelector('h3').textContent=ticket.title; fragment.querySelector('time').textContent=ticket.time; fragment.querySelector('p').textContent=ticket.detail; fragment.querySelector('.requester').textContent=ticket.requester; fragment.querySelector('.ticket-id').textContent=ticket.id;
      const notify=fragment.querySelector('.notify'); notify.textContent=ticket.notified?'Notified ✓':'Notify'; if(ticket.notified)notify.classList.add('sent'); notify.onclick=()=>!ticket.notified&&notifyRequester(ticket);
      fragment.querySelector('.check').onclick=()=>{ticket.fulfilled=!ticket.fulfilled;if(ticket.fulfilled&&!ticket.notified)notifyRequester(ticket);else{if(!ticket.fulfilled)ticket.notified=false;render()}updateUrgent()};area.appendChild(fragment)});queues.appendChild(section)});
  document.querySelector('#queueSubtitle').textContent=`${shown.length} matching ticket${shown.length!==1?'s':''} across ${groups.length} department${groups.length!==1?'s':''}`; document.querySelector('#filterCount').textContent=selectedFilter==='all'?'':'· 1'; updateUrgent()
}
renderNav(); render();
document.querySelector('#search').addEventListener('input',event=>{query=event.target.value.toLowerCase();render()}); document.querySelector('#sort').addEventListener('change',render); document.querySelector('#filterButton').onclick=()=>{const panel=document.querySelector('#filterPanel');panel.hidden=!panel.hidden}; document.querySelectorAll('.chip').forEach(button=>button.onclick=()=>{document.querySelectorAll('.chip').forEach(chip=>chip.classList.remove('selected'));button.classList.add('selected');selectedFilter=button.dataset.filter;render()}); document.querySelector('#collapseAll').onclick=event=>{collapsed=!collapsed;event.currentTarget.innerHTML=`${collapsed?'Expand all':'Collapse all'} <span>${collapsed?'⌄':'⌃'}</span>`;render()}; document.querySelector('#refreshButton').onclick=event=>{event.currentTarget.classList.add('spin');setTimeout(()=>event.currentTarget.classList.remove('spin'),600)};
