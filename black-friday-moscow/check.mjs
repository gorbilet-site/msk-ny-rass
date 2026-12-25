import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=f=>readFile(new URL(f,import.meta.url),'utf8');
const json=async f=>JSON.parse(await read(f));
const channel=await json('channel.json');
const events=await json('events.json');
const links=await json('links.json');
const photos=await json('photo-sources.json');
assert.deepEqual(channel.source==='inst'?{source:'inst',medium:'bio_msk'}:{source:'vk',medium:'rassilka_msk'},channel);
const campaigns={
 peshexcursion_msk:[1,3,4,5,7,8,9],
 avtexcursion_msk:[2,6,26,27,28,29],
 spektakl_msk:[10,13,14,15,16,17,18,19,20,21,22,23,24,25],
 korabli_msk:[11],mesta_msk:[12],
};
assert.equal(events.length,29);
assert.equal(new Set(events.map(e=>e.id)).size,29);
assert.equal(links.length,29);
assert.equal(new Set(links.map(l=>l.url)).size,29);
assert.deepEqual(Array.from({length:7},(_,i)=>events.filter(e=>e.group===i+1).length),[2,6,5,6,1,5,4]);
const page=await read('../docs/index.html');
assert.equal((page.match(/class="buy"/g)||[]).length,29);
assert.equal((page.match(/src="data:image\/webp/g)||[]).length,30);
assert.equal((page.match(/data:font\/woff2/g)||[]).length,2);
assert.ok(!/(href|src)="assets\/|url\(['"]?assets\/|\{\{(?:data|cards|topics)\}\}/.test(page));
let slots=0;
for(const [i,e] of events.entries()){
 const label=e.title;
 const u=new URL(links[i].url);
 assert.equal(links[i].title,label);
 assert.equal(u.origin+u.pathname,e.url,label);
 assert.match(e.url,/^https:\/\/gorbilet\.ru\/msk\/actions\/[a-z\d-]+\/$/);
 const cat=Object.keys(campaigns).find(k=>campaigns[k].includes(e.id));
 assert.ok(cat,label);
 assert.equal(e.campaign,cat,label);
 assert.equal([...u.searchParams].length,5);
 assert.deepEqual(Object.fromEntries(u.searchParams),{
  utm_source:channel.source,utm_medium:channel.medium,utm_campaign:cat,
  utm_content:u.pathname.split('/').at(-2),utm_term:'newyear2027'
 },label);
 const article=page.split('<article data-id="'+e.id+'"')[1]?.split('</article>')[0];
 assert.ok(article?.includes('href="'+u.href.replaceAll('&','&amp;')+'"'),label);
 assert.equal(photos.find(p=>p.id===e.id).offer,e.url,label);
 assert.ok(Object.keys(e.dates).length,label);
 for(const [date,times] of Object.entries(e.dates)){
   assert.match(date,/^(2026-12|2027-01)-\d\d$/);
   assert.ok(times.length>0 && new Set(times.map(([t])=>t)).size===times.length,label);
   for(const [time,price] of times){
     assert.match(time,/^([01]\d|2[0-3]):[0-5]\d$/);
     assert.ok(Number.isFinite(price)&&price>0,label);
     slots++;
   }
 }
}
console.log(channel.medium+' OK, 29 offers, 7 topics, '+slots+' sessions, 29 verified ticket URLs');
