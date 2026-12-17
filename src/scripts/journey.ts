import { weather } from './weather';
const q=<T extends HTMLElement=HTMLElement>(selector:string,root:ParentNode=document)=>root.querySelector<T>(selector)!;
const many=(selector:string,root:ParentNode=document)=>Array.from(root.querySelectorAll<HTMLElement>(selector));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function flash(el:Element,frames:Keyframe[],duration:number){
 if(!reduced.matches)el.animate(frames,{duration,easing:'cubic-bezier(.24,.76,.25,1)'});
}
function station(signal:AbortSignal){
 const buttons=many('[data-year]');
 if(!buttons.length)return;
 const title=q('.ticket-main strong');
 const fit=()=>{
   if(!title.isConnected||!title.clientWidth)return;
   title.style.removeProperty('font-size');
   const initial=parseFloat(getComputedStyle(title).fontSize);
   const full=title.textContent||'';
   title.title=full;
   const margin=Math.min(8,title.clientWidth*.035);
   const maxHeight=title.parentElement!.clientHeight-q('.ticket-main>div').offsetHeight-q('.ticket-main small').offsetHeight-parseFloat(getComputedStyle(title.parentElement!).paddingTop)*2-4;
   for(let n=initial;n>=15;n-=.75){
     title.style.fontSize=n+'px';
     if(title.scrollHeight<=maxHeight+1&&title.scrollWidth<=title.clientWidth+margin&&title.scrollHeight<=title.clientHeight+1)break;
   }
 };
 const resize=new ResizeObserver(fit);resize.observe(title.parentElement!);
 signal.addEventListener('abort',()=>resize.disconnect(),{once:true});
 document.fonts.ready.then(fit);document.fonts.addEventListener('loadingdone',fit,{signal});
 let active=0,pick=0;
 function show(year:number,article:number){
   active=year;pick=article;
   const btn=buttons[active], number=btn.dataset.year;
   const rows=many('#year-'+number+' .posts-list-item'),row=rows[pick];
   const link=q<HTMLAnchorElement>('.posts-list-name',row);
   const ticket=q<HTMLAnchorElement>('.ticket-main');
   ticket.href=link.href;
   q('time',ticket).textContent=q('time',row).textContent;
   q('b',ticket).textContent=number!;
   q('strong',ticket).textContent=link.textContent;fit();
   q('small span',ticket).textContent=(pick+1)+' / '+rows.length;
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
   const browse=q<HTMLAnchorElement>('#year-browse');
   browse.textContent='浏览 '+number+' 年的 '+rows.length+' 篇';
   browse.href='#year-'+number;
   const rail=q('.rails');
   rail.scrollTo({left:btn.offsetLeft-rail.clientWidth/2+btn.clientWidth/2,behavior:reduced.matches?'instant':'smooth'});
   flash(q('.ticket'),[{transform:'translateY(20%) rotate(5deg) scale(.96)',opacity:.2},{transform:'translateY(-3%) rotate(-3deg)',opacity:1,offset:.7},{transform:'rotate(-2deg)'}],620);
   flash(q('.station .land-image'),[{filter:'brightness(1.42) blur(4px)',transform:'scale(1.07)'},{filter:'brightness(1) blur(0px)',transform:'scale(1.01)'}],810);
 }
 buttons.forEach((b,i)=>{
   b.onclick=()=>show(i,i===active?(pick+1)%many('#year-'+b.dataset.year+' li').length:0);
   b.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();const idx=(i+(e.key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length;
    buttons[idx].focus({preventScroll:true});show(idx,0);
   };
 });
 q('[data-stub]').onclick=()=>{
   const n=many('#year-'+buttons[active].dataset.year+' li').length;
   if(n>1)show(active,(pick+1+Math.floor(Math.random()*(n-1)))%n);
   else show((active+1+Math.floor(Math.random()*(buttons.length-1)))%buttons.length,0);
 };
}
function room(){
 const root=q('#study');
 if(!root)return;
 const dialog=q<HTMLDialogElement>('#notepaper');
 const notes=many('.note-nav button');
 many('[data-object]').forEach(b=>b.onclick=()=>{
   const marker=notes[Number(b.dataset.object)];
   const data=marker.dataset;
   notes.forEach(it=>it.setAttribute('aria-pressed',String(it===marker)));
   q('h2',dialog).textContent=data.title!;
   q('p',dialog).textContent=data.note!;
   const cta=q<HTMLAnchorElement>('a',dialog);
   cta.href=data.href!;cta.textContent=data.cta!;
   if(!dialog.open)dialog.showModal();
   flash(q('.note-inside'),[{opacity:.25,transform:'perspective(500px) rotateY(20deg)'},{opacity:1,transform:'none'}],460);
 });
 q('[data-fold]').onclick=()=>dialog.close();
 dialog.onclick=e=>{
   const r=dialog.getBoundingClientRect();
   if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
 };
 const rain=q('[data-rain]');
 rain.onclick=()=>{
   const dry=root.classList.toggle('dry');
   rain.setAttribute('aria-pressed',String(!dry));
   const stage=q('.painting-stage',root);
   stage.dataset.effect=dry?'dust':'window';
   stage.dataset.gesture=dry?'glow':'rain';
 };
 many('[data-lamp]').forEach(btn=>btn.onclick=()=>{
   const off=root.classList.toggle('lamp-off');
   many('[data-lamp]').forEach(k=>{k.setAttribute('aria-pressed',String(off));q('span',k).textContent=off?'开灯':'关灯';});
 });
}
function stars(){
 const buttons=many('[data-friend]');if(!buttons.length)return;
 const panel=q('.star-letter'),sky=q('.sky-web'),line=sky.querySelector('polyline')!;
 const size=8;let selected=0;
 const positions=[
 [[9,43],[25,14],[42,36],[63,9],[85,32],[74,67],[48,82],[22,75]],
 [[10,18],[16,61],[40,81],[37,35],[56,13],[73,39],[87,79],[61,73]],
 [[8,46],[26,18],[41,55],[59,23],[84,10],[86,57],[65,82],[24,85]]
 ];
 function select(i:number,initial=false){
  const page=Math.floor(i/size),pos=positions[page%3];
  const change=initial||page!==Math.floor(selected/size);
  selected=i;
  const btn=buttons[i];const d=btn.dataset;
  buttons.forEach((b,j)=>{
    b.hidden=Math.floor(j/size)!==page;
    if(!b.hidden){
      b.style.left=pos[j%size][0]+'%';b.style.top=pos[j%size][1]+'%';
      b.setAttribute('aria-pressed',String(i===j));
    }
  });
  line.setAttribute('points',pos.slice(0,Math.min(size,buttons.length-page*size)).map(p=>p.join(',')).join(' '));
  if(change&&!initial)flash(sky,[{opacity:.06,transform:'scale(.87) rotate(-3deg)'},{opacity:1,transform:'scale(1)'}],660);
  const badge=q('.mini-portrait',panel);
  badge.textContent=d.mark!;
  if(d.logo){const img=new Image();img.alt='';img.src=d.logo;img.onerror=()=>img.remove();badge.appendChild(img);}
  q('strong',panel).textContent=q('span',btn).textContent;
  q('small',panel).textContent=d.domain!;
  q('p',panel).textContent=d.info!;
  q<HTMLAnchorElement>('a',panel).href=d.address!;
  if(!initial)flash(panel,[{opacity:.52,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],490);
 }
 buttons.forEach((b,i)=>b.onclick=()=>select(i));
 q('[data-newsky]').onclick=()=>select((Math.floor(selected/size)+1)*size% (Math.ceil(buttons.length/size)*size));
 q('[data-lucky]').onclick=()=>select((selected+1+Math.floor(Math.random()*(buttons.length-1)))%buttons.length);
 select(0,true);
 const input=q<HTMLInputElement>('.directory-find input'),status=q('.friends-total span');
 const original=status.textContent;
 const more=q<HTMLDetailsElement>('.friends-more');
 input.oninput=()=>{
  const term=input.value.trim().toLowerCase();let matches=0;
  many('.friends-grid li').forEach(li=>{const ok=(li.textContent||'').toLowerCase().includes(term);li.hidden=!ok;if(ok)matches++;});
  many('.friends-list-section,.friends-subsection').forEach(s=>s.hidden=!q('li:not([hidden])',s));
  if(more){more.open=!!term;more.hidden=!q('li:not([hidden])',more);q('.friends-more-count',more).textContent=String(many('li:not([hidden])',more).length);}
  status.textContent=term?(matches?'找到了 '+matches+' 个站点':'没找到匹配的站点'):original;
 };
}
function film(signal:AbortSignal){
 const article=q('#article');if(!article)return;
 const bar=q('.film-tools'),roll=q('[data-rolling]'),speed=q('[data-speed]');
 let speedIndex=1,position=0,raf=0,last=0;
 const speeds=[.65,1,1.5,2];
 const stop=()=>{cancelAnimationFrame(raf);raf=0;roll.setAttribute('aria-pressed','false');q('span',roll).textContent='自动滚动';};
 function reading(t:number){
  if(document.hidden){last=t;}else{
   position+=Math.max(0,Math.min(70,t-last))*.023*speeds[speedIndex];last=t;
   window.scrollTo(0,position);
   if(article.getBoundingClientRect().bottom<innerHeight*.70||scrollY+innerHeight>=document.documentElement.scrollHeight-1)return stop();
  }
  raf=requestAnimationFrame(reading);
 }
 function enter(){
  const top=article.getBoundingClientRect().top;
  const offset=top>innerHeight*.35?0:Math.max(0,-top/Math.max(1,article.offsetHeight));
  const on=document.body.classList.toggle('film');
  bar.hidden=!on;stop();
  const loc=on&&!offset?q('.cinema-title'):article;
  const next=scrollY+loc.getBoundingClientRect().top+article.offsetHeight*offset-(on?56:110);
  window.scrollTo(0,Math.max(0,next));
  (on?roll:q('.reading-tools [data-cinema]')).focus({preventScroll:true});
 }
 // The player listens on document first. A gesture on the entrance also starts the correct record.
 document.addEventListener('click',e=>{
   if(e.target instanceof Element&&e.target.closest('[data-cinema]'))enter();
 },{signal});
 speed.onclick=()=>{speedIndex=(speedIndex+1)%speeds.length;speed.textContent=speeds[speedIndex]+'×';};
 roll.onclick=()=>{
  if(raf)return stop();
  if(article.getBoundingClientRect().bottom<innerHeight*.71)window.scrollTo(0,scrollY+article.getBoundingClientRect().top-70);
  position=scrollY;last=performance.now();roll.setAttribute('aria-pressed','true');q('span',roll).textContent='暂停滚动';
  raf=requestAnimationFrame(reading);
 };
 for(const action of ['wheel','touchstart','pointerdown'])window.addEventListener(action,e=>{
  if(e.target instanceof Element&&!e.target.closest('.film-tools'))stop();
 },{passive:true,signal});
 document.addEventListener('keydown',e=>{
  if(!document.body.classList.contains('film')||q('dialog[open]'))return;
  if(e.key==='Escape'&&!e.defaultPrevented&&q('#sleeve').hidden)enter();
  else if(['ArrowUp','ArrowDown','PageDown','PageUp','Home','End'].includes(e.key)) stop();
 },{signal});
 signal.addEventListener('abort',stop,{once:true});
}
let scene:AbortController|undefined;
function init(){
 scene?.abort();scene=new AbortController();
 const {signal}=scene;
 station(signal);room();stars();film(signal);
 const stage=q('#story,.painting-stage');
 if(stage)weather(stage,signal);
}
document.addEventListener('astro:before-swap',()=>scene?.abort());
document.addEventListener('astro:page-load',init);init();
