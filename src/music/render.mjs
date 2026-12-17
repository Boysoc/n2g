import { Mp3Encoder } from '@breezystack/lamejs';
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
// Small, deterministic additive instrument bank, only evaluated during Astro builds.
const sr=22050, pi=Math.PI*2, voices=new Map();
function sample(timbre,note){
 const id=timbre+note;
 if(voices.has(id))return voices.get(id);
 const f=440*2**((note-69)/12), a=pi*f/sr;
 const w=new Float32Array(sr*5);
 const [attack,tail,decay,second,third,fourth,detune]=({
  celesta:[.007,.85,2.9,.09,.33,.07,1.001],
  piano:[.005,1.04,2.2,.37,.16,.09,1.0009],
  guitar:[.009,.88,1.35,.28,.22,.06,1.0015],
  rhodes:[.02,1.3,1.46,.09,.10,.06,1.0012],
  harp:[.005,.79,2.35,.26,.21,.07,1.002],
  cello:[.58,4.1,3,.26,.09,.04,1.003],
  bass:[.06,1.27,1,.16,.04,.01,1.001]
 })[timbre];
 for(let j=0;j<w.length;j++){
  const t=j/sr,x=a*j,env=(1-Math.exp(-t/attack))*Math.exp(-t/tail);
  const h=timbre==='celesta'?2.993:3.002;
  w[j]=env*(.7*Math.sin(x)+.3*Math.sin(x*detune)+
     Math.exp(-t*decay)*(second*Math.sin(2.001*x)+third*Math.sin(h*x)+fourth*Math.sin(4.011*x)));
 }
 voices.set(id,w);return w;
}
const triads={
 C:[36,43,52,55,59,62],F:[41,48,52,57,60,67],G:[43,50,53,59,62,69],D:[38,45,48,53,57,64],
 A:[45,52,55,60,64,71],E:[40,47,50,55,59,64],B:[35,43,50,55,59,62],H:[40,48,52,55,60,64]
};
const passages=['CFGADEGC','AFCHDFGC','FGEADGCC','CHFADEGC','FCGADFHC','CEAFDGCC','DGAEFGCC'];
const lines=[[0,1,2,3,4,3,2,1],[0,2,3,4,1,3,2,4],[0,1,3,2,4,3,5,4],[0,3,4,3,2,4,1,3]];
const offsets=[[0,1,1.5,3],[.5,1.5,2,2.5],[0,1.5,2],[0,1,2.5,3],[.5,1,2,3.5],[0,2,3],[0,1.5,2.5],[0,1,1.5,2.5,3]];
function render({seed,voice,bpm,effect}){
 let state=seed;
 const rnd=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
 const pick=arr=>arr[Math.floor(rnd()*arr.length)];
 const shift=pick([-5,-3,-2,0,2,3,5]), beat=60/bpm;
 const tone=pick(voice==='rhodes'?['rhodes','piano']:['piano','harp','guitar']);
 const theme=pick(passages),bridge=pick(passages);
 const form=theme.slice(0,4)+theme+bridge.slice(0,4)+theme.slice(-4);
 const motif=Array.from({length:4},()=>({rhythm:pick(offsets),line:pick([[2,3,4,5,4],[4,3,2,3,4],[3,2,4,3,2],[2,3,5,4,3],[3,4,5,3,4]])}));
 const pattern=pick(lines), slow=voice==='celesta'||effect==='rain';
 const total=Math.ceil((80*beat+5)*sr), left=new Float32Array(total),right=new Float32Array(total);
 function note(when,duration,n,volume,v,pan){
  const s=sample(v,n+shift);
  const at=Math.max(0,Math.round((.06+when*beat+.026*(rnd()-.5))*sr));
  const release=(v==='cello'?.83:.30)*sr;
  const len=Math.min(s.length,total-at,Math.floor(duration*beat*sr+release));
  const level=volume*(.91+rnd()*.16),l=level*(1-pan),r=level*(1+pan);
  for(let i=0;i<len;i++){
   const z=s[i]*Math.min(1,(len-i)/release);
   left[at+i]+=l*z;right[at+i]+=r*z;
  }
 }
 for(let bar=0;bar<form.length;bar++){
  const chord=triads[form[bar]], t=bar*4, final=bar===19;
  const strong=bar>3&&bar<17;
  if(strong||bar%2===0){
   note(t,3.5,chord[0]- (chord[0]>40?12:0),.19,'bass',.035);
   if(strong)for(let k=2;k<5;k++)note(t+(k-2)*.084,4,chord[k],.075,'cello',(k-3)*.28);
  }
  for(let j=0;j<8;j++){
    if((slow&&!strong&&j%2)||(bar%4===3&&j>=5)||final&&j>=5)continue;
    note(t+j*(final?.134:.5)+(j%2?.036:0),final?4:j===0?3.3:1.67,chord[pattern[j]],j===0?.32:.185,tone,-.18);
  }
  if(bar<2)continue;
  const m=motif[bar%4],rhythm=final?[0]:bar%4===3?[0,1.5]:(bar===12||bar===14)?pick(offsets):m.rhythm;
  rhythm.forEach((b,k)=>{
    const target=final?72:chord[m.line[k]]+12;
    const n=target>78?target-12:target;
    const len=(rhythm[k+1]??4)-b;
    note(t+b+.028,len+.12,n,final?.37:k===0?.51:.405,voice,.14);
    if((bar>=8&&bar<16)&&k===0&&n<=72)note(t+b+.068,1.8,n+12,.086,'celesta',-.28);
  });
 }
 // Cross-channel room reflections, with a soft cadence rather than a cut.
 for(const [delay,feedback] of [[.041,.12],[.069,.093],[.101,.082],[.146,.072],[.75*beat,.16],[1.5*beat,.069]]){
  const d=Math.round(delay*sr);
  for(let i=d;i<total;i++){left[i]+=right[i-d]*feedback;right[i]+=left[i-d]*feedback;}
 }
 let sq=0;
 for(let i=0;i<total;i++)sq+=left[i]**2+right[i]**2;
 const scale=.106/Math.sqrt(sq/(total*2)),L=new Int16Array(total),R=new Int16Array(total);
 for(let i=0;i<total;i++){
  const fade=Math.min(1,(total-i)/(sr*3));
  L[i]=30500*fade*Math.tanh(left[i]*scale);R[i]=30500*fade*Math.tanh(right[i]*scale);
 }
 const mp3=new Mp3Encoder(2,sr,80),parts=[];
 for(let n=0;n<total;n+=1152)parts.push(Buffer.from(mp3.encodeBuffer(L.subarray(n,n+1152),R.subarray(n,n+1152))));
 parts.push(Buffer.from(mp3.flush()));
 return Buffer.concat(parts);
}
export function soundtrack(item){
 const dir=join(process.cwd(),'node_modules','.cache','xio-press-v2');
 const target=join(dir,item.hash+'.mp3');
 if(existsSync(target))return readFileSync(target);
 const music=render(item);
 try{mkdirSync(dir,{recursive:true});writeFileSync(target,music)}catch{/* a read-only build can skip caching */}
 return music;
}
