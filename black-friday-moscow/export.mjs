import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.dirname(fileURLToPath(import.meta.url));
const dist=path.join(root,'dist');
const read=f=>readFile(path.join(root,f),'utf8');
const put=(f,v)=>writeFile(path.join(root,f),v,'utf8');
const channel=JSON.parse(await read('channel.json'));
const events=JSON.parse(await read('events.json'));
const topics=['Все события','Праздничное','Экскурсии','Развлечения','Спектакли','Балет','Для детей','За город'];
const order=[1,20,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,21,22,23,24,25,26,27,28,29];
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const typo=s=>s.replace(/(?<![а-яё])((?:(?:в|на|с|а|и|со|во|к|от|до|за|о|про|для|по|под|у|из|при|над|без|или|об|что|как|через|из-за|перед|между|вдоль|но|вместе|чтобы|после|когда|где) )+)/giu,t=>t.replaceAll(' ','\u00a0')).replaceAll(' —','\u00a0—');
const icon=name=>`<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const date=iso=>Number(iso.slice(-2))+(iso[5]==='1'?' дек':' янв');
const money=p=>new Intl.NumberFormat('ru-RU').format(p)+' ₽';
const marked=event=>{
  const url=new URL(event.url);
  const slug=url.pathname.split('/').filter(Boolean).at(-1);
  url.search=new URLSearchParams({utm_source:channel.source,utm_medium:channel.medium,utm_campaign:event.campaign,utm_content:slug,utm_term:'newyear2027'});
  return url.href;
};
function card(e,i){
 const days=Object.keys(e.dates);
 const when=days.length===1 ?date(days[0]):date(days[0])+' — '+date(days.at(-1));
 const price=Math.min(...Object.values(e.dates).flat().map(x=>x[1]));
 const title=escape(typo(e.title));
 return `<article data-id="${e.id}" data-group="${e.group}" class="event">
  <div class="photo">
   <img src="assets/winter/${e.id}.webp" width="800" height="484" alt="" ${i<3?'':'loading="lazy"'} decoding="async">
   ${e.discount?`<span class="sale">${e.upTo?'до ':'−'}${e.discount}%</span>`:''}
   <button class="like" type="button" aria-label="В избранное — ${title}" aria-pressed="false">${icon('heart')}</button>
  </div>
  <div class="body">
   <p class="meta">${escape(typo(e.type))} <span>·</span> ${e.age}</p>
   <h2><button class="open" type="button" aria-haspopup="dialog" aria-controls="details">${title}</button></h2>
   <div class="when">${icon('cal')}<span>${when}</span></div>
  </div>
  <a class="buy" target="_blank" rel="noopener noreferrer" href="${escape(marked(e))}" aria-label="Билеты — ${title}"><span>от ${money(price)}</span><strong>Билеты ${icon('arrow')}</strong></a>
 </article>`;
}
const ordered=order.map(id=>events.find(e=>e.id===id));
assert.equal(new Set(ordered).size,29);
assert.equal(new Set(events.map(e=>e.url)).size,29);
const data=ordered.map(({id,title,type,description,age,duration,dates})=>({id,title:typo(title),type:typo(type),description:typo(description),age,duration,dates}));
let page=(await read('template.html'))
 .replace('{{topics}}',topics.map((t,i)=>`<button type="button" class="pill" data-topic="${i}" aria-pressed="${i===0}">${t}</button>`).join('\n'))
 .replace('{{cards}}',ordered.map(card).join('\n').replace(/ +$/gm,''))
 .replace('{{data}}',JSON.stringify(data).replaceAll('<','\\u003c'));
await put('dist/index.html',page);
const mime={'.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
const uri=async f=>'data:'+mime[path.extname(f)]+';base64,'+(await readFile(path.join(dist,f))).toString('base64');
for(const f of ['brand.css','styles.css','campaign.css']){
 let css=await read('dist/'+f);
 for(const [,asset] of css.matchAll(/url\(['"]?(assets\/[^'")]+)['"]?\)/g))css=css.replaceAll(asset,await uri(asset));
 page=page.replace(`<link rel="stylesheet" href="${f}">`,()=>'<style>'+css+'</style>');
}
page=page.replace('<script src="app.js" defer></script>','');
const js=await read('dist/app.js');
page=page.replace('</body>',()=>'<script>'+js+'</script>\n</body>');
for(const [,f] of [...page.matchAll(/(?:src|href)="(assets\/[^"]+)"/g)])page=page.replaceAll(f,await uri(f));
assert.ok(!page.includes('url(\'assets/'));
await mkdir(path.join(root,'../docs'),{recursive:true});
for(const f of ['../docs/index.html','../landing.html','dist/landing.html'])await put(f,page);
const links=events.map(e=>({title:e.title,url:marked(e)}));
await put('links.json',JSON.stringify(links,null,2)+'\n');
console.log(channel.medium,events.length,'events',Math.round(page.length/1024)+'KB');
