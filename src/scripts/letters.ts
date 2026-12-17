export {};
let teardown=()=>{};
let mounted:HTMLElement|null=null;
function letters(){
  const box=document.querySelector<HTMLElement>('.mailbox');
  if(box===mounted)return;
  teardown();
  if(!box)return;
  mounted=box;
  const root=box.querySelector<HTMLElement>('.discussion-mount')!;
  const notice=box.querySelector<HTMLElement>('.discussion-notice')!;
  const words=notice.querySelector('span')!;
  const retry=notice.querySelector('button')!;
  const term=box.dataset.canonical!;
  const threadTheme=()=>document.documentElement.dataset.theme==='dark'?'dark_dimmed':'light';
  let deadline=0,run=0;
  let widget:HTMLElement|undefined;
  const color=new MutationObserver(()=>widget?.setAttribute('theme',threadTheme()));
  const watcher=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)){watcher.disconnect();void load();}
  },{rootMargin:'480px 0px'});
  function failed(){
    clearTimeout(deadline);
    notice.hidden=false;retry.hidden=false;
    words.textContent='评论暂时没能打开，可以稍后重试，或给我写信。';
    root.replaceChildren();widget=undefined;
  }
  function receive(event:MessageEvent){
    if(event.origin!=='https://giscus.app'||!widget)return;
    const frame=widget.shadowRoot?.querySelector('iframe');
    if(!frame||frame.contentWindow!==event.source)return;
    const note=event.data?.giscus;
    if(!note)return;
    const missing=String(note.error||'').includes('Discussion not found');
    if(note.error&&!missing){failed();return;}
    if(note.resizeHeight||note.discussion||missing){
      clearTimeout(deadline);notice.hidden=true;
    }
  }
  async function load(){
    const current=++run;
    root.replaceChildren();widget=undefined;
    notice.hidden=false;retry.hidden=true;words.textContent='正在打开评论区…';
    clearTimeout(deadline);
    deadline=window.setTimeout(()=>{++run;failed();},15500);
    try{
      const {GiscusWidget}=await import('giscus');
      if(!root.isConnected||current!==run)return;
      const el=new GiscusWidget();
      Object.assign(el,{
        id:'post-letters',repo:'Boysoc/n2g',repoId:'R_kgDOOz8mAA',category:'Ideas',
        categoryId:'DIC_kwDOOz8mAM4CrNcP',mapping:'specific',term,strict:'0',
        reactionsEnabled:'1',emitMetadata:'1',inputPosition:'top',lang:'zh-CN',
        theme:threadTheme(),loading:'eager'
      });
      widget=el;root.append(el);
    }catch{if(current===run)failed();}
  }
  window.addEventListener('message',receive);
  retry.onclick=()=>void load();
  color.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  teardown=()=>{
    mounted=null;++run;clearTimeout(deadline);watcher.disconnect();color.disconnect();
    window.removeEventListener('message',receive);root.replaceChildren();retry.onclick=null;
    teardown=()=>{};
  };
  if(new URL(location.href).searchParams.has('giscus')||['#comments','#post-letters'].includes(location.hash)){
    box.scrollIntoView({block:'start'});void load();
  }else watcher.observe(box);
}
document.addEventListener('astro:before-swap',()=>teardown());
document.addEventListener('astro:page-load',letters);
if(document.readyState==='complete')letters();
