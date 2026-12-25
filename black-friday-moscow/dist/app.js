'use strict';
const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const data = JSON.parse($('#event-data').textContent);
// Use Moscow time even if a visitor is planning a trip from another time zone.
const nowMSK=new Date(Date.now()+3*3600000).toISOString();
const today=nowMSK.slice(0,10), clock=nowMSK.slice(11,16);
for (const event of data) {
  for (const [key,slots] of Object.entries(event.dates)){
    // The farm admits visitors throughout the day with a day ticket.
    if(key===today && event.id!==12)event.dates[key]=slots.filter(([t])=>t>clock);
    if(key<today || !event.dates[key].length)delete event.dates[key];
  }
}
const byId = new Map(data.map(event=>[event.id,event]));
const cards = $$('.event');
const topicButtons = $$('[data-topic]');
const dateButton = $('#date-button');
const savedButton = $('.saved');
const calendar = $('#calendar');
const details = $('#details');
const storeKey = 'gorbilet:msk:ny2027:starred';
function loadSaved(){
  try {return new Set(JSON.parse(localStorage.getItem(storeKey)||'[]').filter(id=>byId.has(id)))}
  catch {return new Set()}
}
let saved=loadSaved(),topic=0,day='',savedOnly=false,timer;
const formatter = new Intl.NumberFormat('ru-RU');
const price=n=>formatter.format(n)+' ₽';
const date=(key,short=false)=>{
 const m=key.slice(5,7)==='12';
 return Number(key.slice(8))+' '+(short?(m?'дек':'янв'):(m?'декабря':'января'));
};
const countLabel=n=>{
 const rem=n%100;
 return n+' '+(rem>=11&&rem<=14?'событий':n%10===1?'событие':[2,3,4].includes(n%10)?'события':'событий');
};
const enabled=(el,on)=>el.setAttribute('aria-pressed',String(on));
const scrollToList=()=>$('#events').scrollIntoView({block:'start'});
function flash(message) {
 const t=$('#toast');
 clearTimeout(timer);
 t.textContent=message;t.classList.add('show');
 timer=setTimeout(()=>t.classList.remove('show'),2100);
}
function displayDays(keys) {
 const n=keys.length;
 if(!n)return 'Даты уточняются';
 if(n<=2)return keys.map(k=>date(k,true)).join(' и ');
 if(n===3)return keys.map(k=>date(k,true)).join(', ');
 const range=date(keys[0],true)+' — '+date(keys.at(-1),true);
 if((Date.parse(keys.at(-1))-Date.parse(keys[0]))/86400000===n-1)return range;
 const word=n>=11&&n<=14?'дат':n%10===1?'дата':[2,3,4].includes(n%10)?'даты':'дат';
 return range+' · '+n+' '+word;
}
function update(){
 let count=0;
 enabled(savedButton,savedOnly);
 const badge=$('b',savedButton);
 badge.hidden=!saved.size;badge.textContent=saved.size;
 $('.date-control span').textContent=day?date(day):'Все даты';
 dateButton.classList.toggle('on',!!day);
 for(const button of topicButtons)enabled(button,Number(button.dataset.topic)===topic);
 for(const card of cards){
   const id=Number(card.dataset.id),e=byId.get(id);
   const starred=saved.has(id);
   const like=$('.like',card);enabled(like,starred);
   like.setAttribute('aria-label',(starred?'Убрать из избранного — ':'В избранное — ')+e.title);
   card.hidden=(savedOnly&&!starred)||(topic>0&&Number(card.dataset.group)!==topic)||(day!==''&&!e.dates[day]);
   if(card.hidden)continue;
   count++;
   const days=Object.keys(e.dates);
   const values=day?e.dates[day]:Object.values(e.dates).flat();
   const min=Math.min(...values.map(t=>t[1]));
   $('.when span',card).textContent=day?date(day)+(e.id===12?'':' · '+values.map(t=>t[0]).join(', ')):displayDays(days);
   $('.buy span',card).textContent=values.length?'от '+price(min):'Уточнить цену';
   $('.sale',card)?.toggleAttribute('hidden',!values.length);
 }
 const label=countLabel(count);
 $('.total').textContent=label;
 $('.notice').hidden=!(topic||day||savedOnly)||!count;
 $('.notice span').textContent=[savedOnly?'Избранное':'',day?date(day):'',label].filter(Boolean).join(' · ');
 $('.empty').hidden=count>0;
 if(!count){
   const noLikes=savedOnly&&!saved.size;
   $('.empty h2').textContent=noLikes?'В избранном пока пусто':'На этот день ничего не нашлось';
   $('.empty p').textContent=noLikes?'Нажмите на сердечко у события, чтобы сохранить его в этом браузере.':'Попробуйте другую дату или выберите все темы.';
   if(!day&&!noLikes)$('.empty h2').textContent='В этой теме пока нет избранных событий';
 }
}
function reset(){
 topic=0;day='';savedOnly=false;
 $('.topics').scrollLeft=0;update();scrollToList();
}
for(const button of $$('.reset'))button.addEventListener('click',reset);
savedButton.addEventListener('click',()=>{
 savedOnly=!savedOnly;day='';topic=0;$('.topics').scrollLeft=0;
 update();scrollToList();
});
for(const button of topicButtons)button.addEventListener('click',()=>{
 topic=Number(button.dataset.topic);update();
 const row=$('.topics');
 if(row.scrollWidth>row.clientWidth)row.scrollLeft+=button.getBoundingClientRect().left-row.getBoundingClientRect().left-row.clientWidth/2+button.offsetWidth/2;
});
window.addEventListener('storage',event=>{
 if(event.key===storeKey){saved=loadSaved();update()}
});
for(const card of cards){
 const id=Number(card.dataset.id);
 $('.like',card).addEventListener('click',()=>{
   if(saved.has(id))saved.delete(id);else saved.add(id);
   try {
     localStorage.setItem(storeKey,JSON.stringify([...saved]));
     flash(saved.has(id)?'Добавлено в избранное':'Удалено из избранного');
   }catch{flash('Избранное сохранено до закрытия страницы')}
   update();
 });
 $('.open',card).addEventListener('click',()=>showDetails(card,byId.get(id)));
}
const week=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
function add(tag,parent,text,cls){
 const node=document.createElement(tag);if(cls)node.className=cls;node.textContent=text;parent.append(node);return node;
}
function makeCalendar(){
 const area=$('.months');area.replaceChildren();
 const eligible=cards.filter(c=>(!savedOnly||saved.has(+c.dataset.id))&&(!topic||topic===+c.dataset.group));
 for(const [y,m,title] of [[2026,12,'Декабрь 2026'],[2027,1,'Январь 2027']]){
   const section=add('section',area,'');add('h3',section,title);
   const grid=add('div',section,'','month');
   week.forEach(t=>add('span',grid,t));
   const offset=(new Date(y,m-1,1).getDay()+6)%7;
   for(let n=1;n<=31;n++){
     const key=y+'-'+String(m).padStart(2,'0')+'-'+String(n).padStart(2,'0');
     const cnt=eligible.filter(c=>byId.get(+c.dataset.id).dates[key]).length;
     const b=add('button',grid,n,(offset+n-1)%7>4?'weekend':'');
     if(n===1)b.style.gridColumnStart=String(offset+1);
     b.disabled=!cnt;enabled(b,day===key);
     b.setAttribute('aria-label',date(key)+', '+countLabel(cnt));
     b.addEventListener('click',()=>{day=key;calendar.close();update();scrollToList()});
   }
 }
}
dateButton.addEventListener('click',()=>{makeCalendar();calendar.showModal();calendar.scrollTop=0});
$('.all-days').addEventListener('click',()=>{day='';calendar.close();update();scrollToList()});
for(const dialog of [details,calendar]){
 $('.cross',dialog).onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
 });
}
function showDetails(card,e){
 $('.det-pic img').src=$('.photo img',card).src;
 $('.kicker',details).textContent=[e.type,e.duration,e.age].filter(Boolean).join('  ·  ');
 $('#event-title').textContent=e.title;
 $('.description',details).textContent=e.description;
 const cta=$('.det-bottom a');cta.href=$('.buy',card).href;
 const area=$('.sessions');area.replaceChildren();
 if(!Object.keys(e.dates).length){
   add('p',area,'Уточните ближайшие даты и стоимость билетов на Горбилете.');
   details.showModal();details.scrollTop=0;return;
 }
 add('h3',area,e.id===12?'День посещения':'Расписание');
 const holder=add('div',area,'','slots-row');
 const select=add('select',holder,'');
 select.setAttribute('aria-label','Дата события');
 const dates=Object.keys(e.dates);
 for(const d of dates){
   const weekday=new Date(d+'T12:00:00Z').toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow',weekday:'long'});
   select.add(new Option(date(d)+', '+weekday,d));
 }
 select.value=day||dates[0];
 const times=add('div',area,'','slots-row');
 function draw(){
   times.replaceChildren();
   for(const [time,cost] of e.dates[select.value]){
     const span=add('span',times,e.id===12?'Входной билет':time,'session-btn');
     add('small',span,'от '+price(cost));
   }
 }
 select.addEventListener('change',draw);draw();
 details.showModal();details.scrollTop=0;
}
update();
