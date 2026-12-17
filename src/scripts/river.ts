import type {Score} from '../data/album';
export {};
// One persisted audio element follows Astro navigations. Controls use delegated events
// because the article, navigation and panorama are replaced on every page load.
const qs = <T extends HTMLElement = HTMLElement>(s:string) => document.querySelector<T>(s)!;
const all = (s:string) => document.querySelectorAll<HTMLElement>(s);
const deck = qs('#turntable');
const player = qs<HTMLAudioElement>('#music');
const sleeve = qs('#sleeve');
const songs = Array.from(all('[data-song]'), b=>b.dataset);
const slider = qs<HTMLInputElement>('#seek');
const volume = qs<HTMLInputElement>('#volume');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let current = 0;
let gallery:Score[]=[];
let follow=true;
const filter=qs<HTMLInputElement>('#pick');
const bySlug=(slug:string)=>songs.findIndex(s=>s.slug===slug);
const fillList=()=>{
 const term=filter.value.trim().toLowerCase();
 let matches=0;
 all('[data-song]').forEach(b=>{
   const ok=(b.textContent||'').toLowerCase().includes(term);
   b.parentElement!.hidden=!ok;
   if(ok)matches++;
 });
 qs('#empty-track').hidden=!!matches;
};
filter.addEventListener('input',fillList);
function centerTrack(){
 const ol=qs('#sleeve ol'), now=qs('[data-song].picked');
 if(ol&&now&&!now.parentElement!.hidden)ol.scrollTop=now.offsetTop-ol.clientHeight/2+now.offsetHeight/2;
}

let dispose: (()=>void) | undefined;
let lastButton: HTMLElement | null = null;
let dragging = false;
const save = (name:string,value:string) => {
  try { localStorage.setItem(name,value); } catch { /* use session defaults */ }
};
const clock = (s:number) => Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const trackDuration = () => Number.isFinite(player.duration) ? player.duration : (Number(songs[current].duration)||1);
function time() {
  const len = trackDuration();
  if(!dragging) slider.value=String(Math.round((player.currentTime||0)/len*1000));
  const progress = Number(slider.value)/1000;
  qs('#elapsed').textContent=clock(progress*len);
  qs('#total').textContent=len===1?'--:--':clock(Math.round(len));
  slider.style.setProperty('--amount',progress*100+'%');
  slider.setAttribute('aria-valuetext',clock(progress*len)+' / '+clock(len));
}
function syncDeck() {
  const on=!player.paused && !player.ended;
  const item=songs[current];
  const action=on?'暂停':'播放';
  deck.classList.toggle('spinning',on);
  all('[data-sound=toggle]').forEach(b=>b.setAttribute('aria-label',action));
  qs<HTMLAnchorElement>('#current-essay').href=item.path!;
  qs('#current-essay').textContent=item.slug?.startsWith('_')?'查看页面':'阅读此篇';
  const compact=deck.classList.contains('mini');
  const label=compact?'打开唱片机':action+item.title;
  qs('.lp').setAttribute('aria-label',label);
  qs('.lp').title=label;
  if(!compact)qs('.lp').removeAttribute('aria-expanded');
  qs('.song-name').textContent=item.title!;
  deck.style.setProperty('--label-art','url("'+item.art+'")');
  all('[data-song]').forEach((b,i)=>{
    b.classList.toggle('picked',i===current);
    b.setAttribute('aria-pressed',String(i===current && on));
    b.setAttribute('aria-label',(i===current?action:'播放')+songs[i].title);
  });
  all('[data-play-story]').forEach(btn=>{
    const match = on && btn.dataset.playStory===item.slug;
    btn.setAttribute('aria-pressed',String(match));
    const label=btn.querySelector('span');
    if(label)label.textContent=btn.classList.contains('groove')?(match?'暂停':'播放'):(match?'暂停配乐':'听配乐');
    if(!btn.classList.contains('listen'))btn.setAttribute('aria-label',(match?'暂停':'试听')+(songs[bySlug(btn.dataset.playStory!)]?.title||''));
  });
  if ('mediaSession' in navigator && typeof MediaMetadata !== 'undefined' && on) {
    navigator.mediaSession.metadata=new MediaMetadata({title:item.title, artist:"Xio’s · 随笔唱片",artwork:[{src:item.art!}]});
  }
  time();
}
function panel(open:boolean,trigger?:HTMLElement) {
  if(open && trigger) lastButton=trigger;
  sleeve.hidden=!open;
  deck.classList.toggle('opened',open);
  all('[data-sound=panel], .mini .lp').forEach(b=>b.setAttribute('aria-expanded',String(open)));
  if(open) {
    filter.value='';fillList();requestAnimationFrame(centerTrack);
    qs('[data-sound=close]').focus({preventScroll:true});
  }
  else if(sleeve.contains(document.activeElement)||trigger?.dataset.sound==='close')lastButton?.focus({preventScroll:true});
}
function setShelf(id:string){
  all('[data-rack]').forEach(e=>e.hidden=e.dataset.rack!==id);
  all('[data-shelf]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.shelf===id)));
}
function step(dir:number,playNow:boolean){
  const tray=qs('[data-rack="1"]:not([hidden])');
  if(tray){
    const ids=Array.from(tray.querySelectorAll<HTMLElement>('[data-scene]'),b=>Number(b.dataset.scene));
    const list=[...ids,...songs.map((_,i)=>i).filter(i=>!ids.includes(i))];
    choose(list[(list.indexOf(current)+dir+list.length)%list.length],playNow);
  }else choose(current+dir,playNow);
}
function display(index:number) {
  const story = qs('#story');
  if(!story || !gallery[index])return;
  const track=gallery[index];
  const roaming=!qs('[data-scene="'+index+'"]');
  const active=roaming?-1:index;
  if(roaming){
    const img=qs<HTMLImageElement>('picture.roaming img');
    const box=qs('article.roaming');
    const prev=img.getAttribute('src');
    const source=qs<HTMLSourceElement>('picture.roaming source');
    if(track.portrait)source.srcset=track.portrait;else source.removeAttribute('srcset');
    img.src=track.art;
    img.style.setProperty('filter','hue-rotate('+track.hue+'deg)');
    box.querySelector('.roam-label')!.textContent=track.category;
    box.querySelector('time')!.textContent=track.date||'Xio’s';
    box.querySelector('h1 a')!.textContent=track.title;
    box.querySelectorAll('a').forEach(a=>a.href=track.path);
    box.querySelector('p')!.textContent=track.quote;
    box.querySelector('.read-btn')!.lastChild!.textContent=track.slug.startsWith('_')?'进入场景':'阅读全文';
    if(prev&&prev!==track.art&&!reduced.matches){
      img.animate([{opacity:.28},{opacity:1}],{duration:850});
      box.animate([{opacity:.15},{opacity:1}],{duration:580});
    }
  }
  story.dataset.gesture=track.gesture;
  story.dataset.effect=track.effect;
  story.dataset.art=track.scene;
  story.dataset.seed=String(track.seed);
  story.dataset.bpm=String(track.bpm);
  story.dataset.show=String(index);
  all('[data-panel]').forEach(p=>{
    const selected=Number(p.dataset.panel)===active;
    p.classList.toggle('is-current',selected);
    if(p.tagName==='ARTICLE')p.inert=!selected;
  });
  all('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.scene)===index)));
}
function failed() {
  qs('.audio-msg').textContent='未能播放，请点击曲目重试。';
  panel(true);
  syncDeck();
}
function play() {
  qs('.audio-msg').textContent='';
  if(player.error)player.load();
  void player.play().catch(err=>{ if(err.name!=='AbortError') failed(); });
}
function toggle(){ if(player.paused)play();else player.pause(); }
function choose(index:number, start:boolean) {
  const i=(index+songs.length)%songs.length;
  if(current!==i) {
    current=i;
    dragging=false;
    player.src=songs[i].audio!;
    player.load();
    display(i);
    if(!sleeve.hidden)requestAnimationFrame(centerTrack);
  }
  if(start) play();
  syncDeck();
}
function changeVolume(){
  const muted=player.muted||player.volume===0;
  deck.classList.toggle('muted',muted);
  qs('[data-sound=mute]').setAttribute('aria-label',muted?'取消静音':'静音');
  volume.value=String(muted?0:Math.round(player.volume*100));
  volume.style.setProperty('--amount',volume.value+'%');
}
try { player.volume=Math.min(1,Math.max(0,Number(localStorage.getItem('xio-volume')||'.66'))); } catch {}
changeVolume();
player.addEventListener('volumechange',changeVolume);
volume.addEventListener('input',()=>{
  player.muted=false;
  player.volume=Number(volume.value)/100;
  save('xio-volume',String(player.volume));
  changeVolume();
});
slider.addEventListener('input',()=>{
  dragging=true;
  time();
});
slider.addEventListener('change',()=>{
  const position=Number(slider.value)/1000*trackDuration();
  dragging=false;
  if(!player.readyState && player.networkState===0) player.load();
  player.currentTime=position;
  time();
});
slider.addEventListener('pointercancel',()=>{dragging=false;time();});
player.addEventListener('timeupdate',time);
player.addEventListener('loadedmetadata',time);
player.addEventListener('play',syncDeck);
player.addEventListener('pause',syncDeck);
player.addEventListener('ended',()=>{
  const tied=qs('[data-track]')?.dataset.track;
  if(follow&&tied===songs[current].slug){player.currentTime=0;play();}
  else step(1,true);
});
player.addEventListener('error',()=>{if(!player.paused||player.networkState===3)failed();});
if ('mediaSession' in navigator){
  for (const [action,handler] of [['nexttrack',()=>step(1,true)],['previoustrack',()=>step(-1,true)],['play',play],['pause',()=>player.pause()]] as const) {
    try { navigator.mediaSession.setActionHandler(action,handler); } catch {}
  }
}
function menu(open:boolean) {
  qs('.mast').classList.toggle('menu-open',open);
  const trigger=qs('.menu-trigger');
  trigger.setAttribute('aria-expanded',String(open));
  trigger.setAttribute('aria-label',open?'关闭导航':'打开导航');
}
function focusView(open:boolean) {
  if(!qs('#story,.portal'))return;
  document.body.classList.toggle('scenery-only',open);
  for(const el of all('.mast,.verses,.shelves,.continue,#turntable,.portal>:not(.painting-stage),#main-content,.colophon'))el.inert=open;
  if(open){
    menu(false);
    panel(false);
    window.scrollTo(0,0);
    qs('#resume').focus({preventScroll:true});
  }else qs('.scenery')?.focus({preventScroll:true});
}
const faces=['book','kai','sans'];
const names=['思源宋体','霞鹜文楷','系统黑体'];
function readingState(){
  const face=Math.max(0,faces.indexOf(document.documentElement.dataset.face||'book'));
  all('button[data-face]').forEach(b=>{
    b.textContent=['宋','楷','黑'][face];
    b.title=names[face]+' · 切换为'+names[(face+1)%3];
    b.setAttribute('aria-label','切换正文字体，当前'+names[face]);
  });
  const large=document.documentElement.dataset.size==='large';
  const dark=document.documentElement.dataset.theme==='dark';
  const theme=qs('[data-theme-toggle]');
  theme.setAttribute('aria-label',dark?'浅色阅读':'深色阅读');
  theme.title=dark?'浅色阅读':'深色阅读';
  for(const size of all('[data-type]')){
    size.setAttribute('aria-pressed',String(large));
    size.setAttribute('aria-label',large?'恢复正文字号':'放大正文字号');
  }
}
document.addEventListener('click',e=>{
  const target=e.target;
  if(!(target instanceof Element)) return;
  if(!target.closest('#turntable')&&!sleeve.hidden)panel(false);
  if(target.closest('.menu-trigger')){menu(!qs('.menu-open'));return;}
  if(qs('.menu-open') && (!target.closest('.mast')||target.closest('a')))menu(false);
  const b=target.closest('button');
  if(!b)return;
  const d=b.dataset;
  if('scenery' in d){focusView(!document.body.classList.contains('scenery-only'));return;}
  if('themeToggle' in d){
    const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';
    document.documentElement.dataset.theme=theme;
    save('theme',theme);readingState();return;
  }
  if(d.shelf!==undefined){
    setShelf(d.shelf);
    const first=qs('[data-rack]:not([hidden]) [data-scene]');
    if(first)choose(Number(first.dataset.scene),!player.paused);
    return;
  }
  if('face' in d){
    const root=document.documentElement;
    const choice=faces[(Math.max(0,faces.indexOf(root.dataset.face||'book'))+1)%faces.length];
    root.dataset.face=choice;save('xio-face',choice);readingState();return;
  }
  if('type' in d){
    const size=document.documentElement.dataset.size==='large'?'normal':'large';
    document.documentElement.dataset.size=size;
    save('xio-type',size);readingState();return;
  }
  if(d.scene!==undefined){choose(Number(d.scene),!player.paused);return;}
  const song = d.song!==undefined?Number(d.song):d.playStory?bySlug(d.playStory):-1;
  if(song>=0){if(song===current)toggle();else choose(song,true);return;}
  if('cinema' in d&&!document.body.classList.contains('film')){
    const i=bySlug(qs('[data-track]')?.dataset.track||'');
    if(i!==-1&&(i!==current||player.paused))choose(i,true);
    return;
  }
  switch(d.sound){
    case 'shuffle': {
      const n=songs.filter(s=>!s.slug?.startsWith('_')).length;
      if(n>0)choose((current+1+Math.floor(Math.random()*Math.max(1,n-1)))%n,true);
      break;
    }
    case 'follow':follow=!follow;save('xio-follow',String(follow));b.setAttribute('aria-pressed',String(follow));break;
    case 'record': if(deck.classList.contains('mini'))panel(Boolean(sleeve.hidden),b);else toggle();break;
    case 'toggle':toggle();break;
    case 'panel':panel(Boolean(sleeve.hidden),b);break;
    case 'close':panel(false,b);break;
    case 'prev':step(-1,true);break;
    case 'next':step(1,true);break;
    case 'loop':player.loop=!player.loop;b.textContent=player.loop?'单曲循环':'列表循环';break;
    case 'mute':if(!player.volume){player.volume=.66;player.muted=false;}else player.muted=!player.muted;break;
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(!sleeve.hidden) {e.preventDefault();panel(false);lastButton?.focus({preventScroll:true});return;}
    if(qs('.menu-open')) {menu(false);qs('.menu-trigger').focus();}
    if(qs('.scenery-only'))focusView(false);
  }
  if(e.target instanceof Element && e.target.closest('input, textarea, [contenteditable], dialog'))return;
  if(!qs('#story')||scrollY>40||!sleeve.hidden||e.altKey||e.metaKey||e.ctrlKey)return;
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();step(e.key==='ArrowLeft'?-1:1,!player.paused);
  }
});
function onScroll(){
  const story=qs('#story');
  const top=!!story && scrollY < story.clientHeight*.7;
  const mini=!story || scrollY>Math.min(80,story.clientHeight*.09);
  if(deck.classList.contains('mini')!==mini){
    deck.classList.toggle('mini',mini);syncDeck();
  }
  const header=qs('.mast');
  const portal=qs('.portal');
  header.classList.toggle('scrolled',portal ? scrollY>Math.max(35,portal.clientHeight*.14) : !!story && !top);
  if(story){
    const links=all('#main-links a');
    [links[0],links[1]].forEach((a,i)=>{
      a.classList.toggle('active',top===(i===0));
      if(top===(i===0))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
  }
  const progress=qs('#scroll-progress');
  if(progress){
    const article=qs('#article');
    const bottom=article.getBoundingClientRect().bottom+scrollY-innerHeight*.7;
    progress.style.transform='scaleX('+Math.min(1,scrollY/Math.max(1,bottom))+')';
  }
}
let queued = false;
function queueScroll(){if(!queued){queued=true;requestAnimationFrame(()=>{onScroll();queued=false;});}}
addEventListener('scroll',queueScroll,{passive:true});
addEventListener('resize',queueScroll,{passive:true});
function landscape(story:HTMLElement){
  const abort = new AbortController();
  const {signal} = abort;
  let origin:Touch|null=null;
  story.addEventListener('touchstart',e=>{
    origin=e.touches.length===1 && !(e.target as Element).closest('button,a') ?e.touches[0]:null;
  },{passive:true,signal});
  story.addEventListener('touchend',e=>{
    if(!origin)return;
    const x=e.changedTouches[0].clientX-origin.clientX,y=e.changedTouches[0].clientY-origin.clientY;
    if(Math.abs(x)>50 && Math.abs(x)>Math.abs(y)*1.55)step(x>0?-1:1,!player.paused);
    origin=null;
  },{passive:true,signal});
  return ()=>abort.abort();
}
function init(){
  dispose?.();
  const story=qs('#story');
  deck.inert=false;
  try{follow=localStorage.getItem('xio-follow')!=='false';}catch{}
  qs('[data-sound=follow]').setAttribute('aria-pressed',String(follow));
  if(story){
    gallery=JSON.parse(story.dataset.gallery||'[]');
    if(songs[current].slug?.startsWith('_') && (follow||player.paused))choose(0,!player.paused);
    if(player.paused&&current!==0)choose(0,false);
    if(!qs('[data-rack="0"] [data-scene="'+current+'"]')&&qs('[data-rack="1"] [data-scene="'+current+'"]'))setShelf('1');
    display(current);dispose=landscape(story);
  }else {
    dispose=undefined;
    const tied=bySlug(qs('[data-track]')?.dataset.track||'');
    if(tied>=0&&tied!==current&&(follow||player.paused))choose(tied,!player.paused);
  }
  readingState();onScroll();syncDeck();queueScroll();
}
document.addEventListener('astro:before-swap',event=>{
  const page=(event as Event & {newDocument:Document}).newDocument;
  page.documentElement.dataset.theme=document.documentElement.dataset.theme;
  page.documentElement.dataset.size=document.documentElement.dataset.size||'normal';
  page.documentElement.dataset.face=document.documentElement.dataset.face||'book';
  dispose?.();dispose=undefined;panel(false);
});
document.addEventListener('astro:page-load',init);
reduced.addEventListener('change',init);
init();
