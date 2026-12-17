import {gestures,type Gesture} from '../data/interactions';
// Animate independent objects over the painted scene. Motion uses real time, never frame counts.
export function weather(stage:HTMLElement,signal:AbortSignal){
 const canvas=stage.querySelector('canvas')!;
 const c=canvas.getContext('2d')!;
 if(!c)return;
 const small=matchMedia('(prefers-reduced-motion: reduce)');
 const surface=stage.closest<HTMLElement>('.portal')||stage, image=stage.querySelector<HTMLElement>('.panorama,.land-image')!;
 const music=document.querySelector<HTMLAudioElement>('#music')!;
 const sky=surface.id==='sky', desk=surface.id==='study',station=surface.id==='station';
 let w=1,h=1,frame=0,then=0,on=false,tx=0,ty=0,px=0,py=0,seed=-1;
 const tau=Math.PI*2,cos=Math.cos,sin=Math.sin;
 const loop=(x:number)=>x-Math.floor(x);
 let parts:number[][]=[];
 const hits:{x:number,y:number,t:number}[]=[];
 function rng(n:number){return ()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296;};}
 function resize(){
   const dpr=Math.min(1.45,window.devicePixelRatio||1);w=stage.clientWidth;h=stage.clientHeight;
   canvas.width=Math.max(1,w*dpr);canvas.height=Math.max(1,h*dpr);
   c.setTransform(dpr,0,0,dpr,0,0);
 }
 const obs=new ResizeObserver(resize);obs.observe(stage);resize();
 const pulse=(x:number,y:number,r:number,color:string,fade:number)=>{
   const gradient=c.createRadialGradient(x,y,0,x,y,r);
   gradient.addColorStop(0,color);gradient.addColorStop(1,'rgba(255,199,109,0)');
   c.globalAlpha=fade;c.fillStyle=gradient;c.fillRect(x-r,y-r,r*2,r*2);
 };
 function line(x:number,y:number,X:number,Y:number,col:string,a:number,d=1){
   c.lineWidth=d;c.strokeStyle=col;c.globalAlpha=a;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
 }
 function dot(x:number,y:number,r:number,a:number,col:string){
   c.globalAlpha=a;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
 }
 function starfall(t:number,period:number){
  const cycle=(t+period*.14)/period,p=loop(cycle)*period;
  if(p>1.6)return;
  const x=w*(.62+.34*Math.abs(sin(Math.floor(cycle)*93+seed))-p*.28),y=h*.055+p*Math.min(w,h*1.55)*.132;
  const xx=x+w*.16,yy=y-Math.min(w,h*1.55)*.075;
  const grad=c.createLinearGradient(x,y,xx,yy);
  grad.addColorStop(0,'#fffdea');grad.addColorStop(.21,'#d6ebffcd');grad.addColorStop(1,'#e1eaff00');
  c.globalAlpha=sin(Math.PI*p/1.6)*.97;c.strokeStyle=grad;c.lineWidth=1.6;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();
  pulse(x,y,10,'#fffbdd',c.globalAlpha*.7);
 }
 function paperPlane(t:number){
   const s=loop(t/18+.21);if(s>.89)return;
   const x=(s*1.48-.23)*w,y=(.39-.15*sin(s*6.3)+.05*sin(s*14))*h;
   c.save();c.translate(x,y);c.rotate(-.26*cos(s*6.3)+.12*cos(s*14));c.scale(w<600?.67:1,w<600?.67:1);
   for(const [color,dx,dy,k] of [['#fff5cd',-31,-9,2],['#ad936f',-17,11,2],['#f7e5bc',-29,6,1]] as const){
    c.fillStyle=color;c.globalAlpha=.91;c.beginPath();c.moveTo(22,-3);c.lineTo(dx,dy);c.lineTo(-14,k);c.fill();
   }
   c.restore();
 }
 function bird(t:number,i:number){
   const x=(loop(t/32+.42+i*.025)*1.36-.16)*w, y=h*(.22+.04*sin(t*.32+i*.75)+i*.019);
   const k=4.3+i%3;
   c.globalAlpha=.62;c.lineWidth=1.5;c.strokeStyle='#162c44';c.beginPath();c.moveTo(x-k*1.5,y+k*sin(t*4+i));c.quadraticCurveTo(x-.5*k,y-2,x,y+2);
   c.quadraticCurveTo(x+.5*k,y-2,x+1.5*k,y+k*sin(t*4+i));c.stroke();
 }
 // In scenery mode hold anywhere to send a small cluster over the river.
 // The leading spark, trailing embers and reflection share a time origin.
 const wishes:{x:number,y:number,t:number,color:string,scale:number}[]=[];
 let holding:number|undefined;
 const free=()=>document.body.classList.contains('scenery-only')&&!small.matches;
 function launch(x:number,y:number){
   if(!free())return;
   const now=performance.now()*.001;
   if(hand()!=='fireworks'){
     if(hand()&&hand()!=='none'){
       active.push({x,y,t:now,kind:hand()});
       if(active.length>3)active.shift();
     }
     return;
   }
   const hue=['#ffc068','#ff8d9f','#94d8ff','#ffdfa1','#9dffdb'];
   const start=Math.floor(Math.random()*hue.length);
   const radius=Math.min(w*.25,h*.21,212);
   for(let i=0;i<4;i++){
     const X=x+[0,-1.12,1.03,-.35][i]*radius,Y=y+[-.1,.51,.39,-.44][i]*radius;
     wishes.push({x:Math.min(w*.88,Math.max(w*.12,X)),y:Math.max(h*.14,Math.min(h*.54,Y)),
       color:hue[(start+i)%5],scale:radius*[1,.64,.72,.87][i],t:now+.44+i*.39});
   }
   if(wishes.length>10)wishes.splice(0,wishes.length-10);
 }
 const release=()=>{clearTimeout(holding);holding=undefined;};
 // The same gesture can call up a very different object in each scene.
 const hand=()=>stage.dataset.gesture as Gesture;
 const label=document.querySelector<HTMLElement>('.wish-hint');
 let hintAnimation:Animation|undefined;
 const say=()=>{
   if(!label)return;
   hintAnimation?.cancel();
   label.hidden=!gestures[hand()];
   label.querySelector('span')!.textContent=gestures[hand()]?'长按画面，'+gestures[hand()]:'';
   if(free()&&!label.hidden)hintAnimation=label.animate([{opacity:0},{opacity:1,offset:.15},{opacity:1,offset:.68},{opacity:0}],{duration:3300});
 };
 const active:{t:number,x:number,y:number,kind:Gesture}[]=[];
 const clear=()=>{active.length=0;wishes.length=0;hits.length=0;release();};
 const observer=new MutationObserver(()=>{clear();say();});
 observer.observe(stage,{attributes:true,attributeFilter:['data-gesture','data-seed']});
 signal.addEventListener('abort',()=>{observer.disconnect();hintAnimation?.cancel();},{once:true});
 say();
 function unfurl(t:number){
   if(!free()){active.length=0;return;}
   while(active.length&&t-active[0].t>4.2)active.shift();
   for(const {x,y,t:start,kind} of active){
     const a=Math.max(0,t-start);
     const range=Math.min(w*.49,h*.4,370);
     if(kind==='echo'||kind==='rain'){
       const soft=kind==='rain';
       for(let i=0;i<(soft?22:6);i++){
         const [u,v,d]=parts[i],q=a-(soft?2.3*d:.28*i);
         if(q<0||q>2.35)continue;
         const X=soft?u*w:x,Y=soft?v*h:y;
         const radius=(5+range*(soft?.41:1.32))*(1-Math.exp(-1.18*q));
         const fade=(1-q/2.35)**2;
         c.save();c.translate(X,Y);
         for(let ring=0;ring<2;ring++){
           const R=radius*(1-ring*.048);
           c.globalAlpha=fade*(ring?.39:.8);c.lineWidth=ring?1:1.8;
           c.strokeStyle=soft?'#d1ecff':(i%2?'#ffc99c':'#ffe6cc');
           c.beginPath();c.ellipse(0,0,R,R*(soft?.31:1),0,0,tau);c.stroke();
         }
         if(!soft)for(let j=0;j<38;j++){
           const angle=j*tau/38+q*.06;
           dot(cos(angle)*radius,sin(angle)*radius,1.9,fade,'#ffcd9e');
         }
         c.restore();
       }
       pulse(x,y,85,soft?'#adcdff':'#ffbe88',.45*Math.max(0,1-a));
       continue;
     }
     if(kind==='shower'){
       c.save();c.globalCompositeOperation='lighter';
       for(let i=0;i<22;i++){
         const [u,v,d,b]=parts[i],q=a-(i?v*2.36:0);
         if(q<0||q>1.55)continue;
         const len=(w<560?145:250)*(.55+b);
         const X=(i?u*w:x)+(.56-q)*len*1.9,Y=(i?d*h*.65:y)-(.56-q)*len*.79;
         const grad=c.createLinearGradient(X,Y,X+len,Y-len*.42);
         grad.addColorStop(0,'#fffddd');grad.addColorStop(.24,'#a5d9ffb0');grad.addColorStop(1,'#5d85ff00');
         c.globalAlpha=Math.sin(q/1.55*Math.PI);c.lineWidth=i?.65+1.5*b:2.7;c.strokeStyle=grad;
         c.beginPath();c.moveTo(X,Y);c.lineTo(X+len,Y-len*.42);c.stroke();
         pulse(X,Y,i?6+7*b:17,'#e2f9ff',c.globalAlpha*.9);
       }
       c.restore();continue;
     }
     const count=kind==='lanterns'?8:kind==='birds'?15:kind==='letter'?6:w<540?75:118;
     for(let i=0;i<count;i++){
       const [u,v,d,b,z]=parts[i];
       const age=a-d*(kind==='lanterns'||kind==='letter'?1.1:.48);if(age<0)continue;
       const k=Math.min(1,age/3.45);if(k>=1)continue;
       const opacity=Math.min(1,age*6,(1-k)*3);
       const radius=range*(.33+u)*(1-Math.exp(-age*1.72)),theta=v*tau;
       const X=x+radius*cos(theta)+age*(z-.5)*42,Y=y+radius*sin(theta)-age*33;
       if(kind==='glow'){
         const xx=X+10*cos(age*4+theta),yy=Y+10*sin(age*3+theta),alpha=opacity*(.7+.3*cos(age*4+v*7));
         pulse(xx,yy,8+15*z,'#ffe082',alpha*.72);dot(xx,yy,1+2*z,alpha,'#fff0ab');continue;
       }
       if(kind==='code'){
         c.fillStyle=b>.7?'#fffaca':'#84f8ed';c.globalAlpha=opacity;
         c.font=(12+z*15)+'px monospace';c.fillText('01<>/{}+*'[(Math.floor(age*6)+i)%9],X,Y+age*65);
         continue;
       }
       if(kind==='lanterns'){
         const xx=x+cos(theta)*radius*.87+sin(age*3+b)*15,yy=y-age*h*.16+sin(theta)*radius*.2;
         const L=(7+10*z)*(.7+.45*opacity);
         c.save();c.translate(xx,yy);c.rotate(.12*cos(age*3+v*6));
         pulse(0,0,L*3.8,'#ff9e29',opacity*.72);
         c.globalAlpha=opacity*.97;c.fillStyle='#ffae4f';c.beginPath();c.moveTo(-L,-L);c.quadraticCurveTo(0,-L*1.51,L,-L);c.lineTo(L*.72,L);c.lineTo(-L*.72,L);c.fill();
         dot(0,L*.49,L*.52,opacity,'#fffcd1');c.restore();continue;
       }
       if(kind==='birds'||kind==='letter'){
         const dir=x>w*.57?-1:1,xx=x+dir*(age*w*.25+radius*(u-.5)*.66),yy=y-age*h*(.04+.12*b)+radius*sin(theta)*.52;
         c.save();c.translate(xx,yy);c.scale(dir*(.55+u),.55+u);c.rotate(-.3+.14*cos(age*4+theta));
         c.globalAlpha=opacity;
         if(kind==='birds'){
           c.strokeStyle='#fdf5dc';c.lineWidth=2;c.beginPath();
           const flap=sin(age*7+theta)*8;
           c.moveTo(-12,flap);c.quadraticCurveTo(-5,-3,0,2);c.quadraticCurveTo(5,-3,12,flap);c.stroke();
         }else{
           for(const [fill,dx,dy] of [['#fff3d2',-26,-11],['#c59874',-14,13],['#f3d6af',-23,7]] as const){
             c.fillStyle=fill;c.beginPath();c.moveTo(22,-5);c.lineTo(dx,dy);c.lineTo(-11,1);c.fill();
           }
         }
         c.restore();continue;
       }
       const snow=kind==='snow';
       c.save();c.translate(X+sin(4*age+u*7)*age*13,Y+age*age*(snow?21:42));
       c.rotate(theta+age*(1+b*4));c.globalAlpha=opacity;
       const size=(snow?2.1:4)+z*(snow?6:8);
       if(snow){
         c.strokeStyle='#eafaff';c.lineWidth=1.5;
         for(let arm=0;arm<6;arm++){
           c.rotate(tau/6);c.beginPath();c.moveTo(0,0);c.lineTo(0,size);c.moveTo(-size*.3,size*.69);c.lineTo(0,size*.46);c.lineTo(size*.3,size*.69);c.stroke();
         }
       }else{
         c.scale(size,size*(.25+.72*Math.abs(sin(age*3+theta))));
         if(kind==='confetti'){c.fillStyle=['#ffa052','#ff7061','#ffd781','#fff8e6','#85e6ce'][i%5];c.fillRect(-.58,-.3,1.24,.61);}
         else{
           c.fillStyle=kind==='leaves'?(i%2?'#e28336':'#ffd16d'):(i%2?'#ffb6ce':'#fff1fa');
           c.beginPath();c.moveTo(-1,0);c.bezierCurveTo(-.68,-1.04,.7,-.77,1,.08);c.bezierCurveTo(.26,.83,-.4,.72,-1,0);c.fill();
         }
       }
       c.restore();
     }
   }
 }

 {
   surface.addEventListener('pointerdown',e=>{
     if(!free()||!e.isPrimary||e.button!==0||(e.target as Element).closest('button,a'))return;
     const r=canvas.getBoundingClientRect();release();
     holding=window.setTimeout(()=>launch(e.clientX-r.left,e.clientY-r.top),380);
   },{signal});
   for(const event of ['pointerup','pointercancel','blur'])window.addEventListener(event,release,{signal});
   surface.addEventListener('contextmenu',e=>{if(free())e.preventDefault();},{signal});
   document.addEventListener('keydown',e=>{
     if(free()&&e.key.toLowerCase()==='f'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey)launch(w*.58,h*.33);
   },{signal});
   signal.addEventListener('abort',release,{once:true});
 }
 function blooms(t:number){
   if(!free()){wishes.length=0;return;}
   while(wishes.length&&t-wishes[0].t>2.45)wishes.shift();
   c.save();c.globalCompositeOperation='lighter';
   for(const {x,y,t:start,color,scale} of wishes){
     const a=t-start;if(a<-.44||a>2.45)continue;
     if(a<0){
       const rise=(dt:number)=>y+(h*.88-y)*Math.pow(-dt/.44,1.65);
       const Y=rise(a);
       for(let j=0;j<16;j++)dot(x+cos(j*5)*1.4,rise(a-.004*j),1.75-j*.085,(1-j/16)*.86,'#ffcd7b');
       pulse(x,Y,16,'#ffbb51',.78);continue;
     }
     const k=a/2.45,g=scale*.149;
     pulse(x,y,scale*.69,color,.37*Math.exp(-a*4));
     pulse(x,y,39,'#fff6e2',.85*Math.exp(-a*8));
     const n=w<600?86:146;
     for(let j=0;j<n;j++){
       const angle=j*2.39996,rad=scale*(.48+.53*Math.sqrt(1-(j/n)**2))*(.92+.08*sin(j*113));
       const dx=rad*cos(angle),dy=rad*sin(angle),len=1-Math.exp(-2.45*a);
       const tail=1-Math.exp(-2.45*Math.max(0,a-.082)), fade=Math.pow(1-k,1.1)*(.76+.24*cos(13*a+j*15));
       const X=x+dx*len,Y=y+dy*len+a*a*g;
       line(x+dx*tail,y+dy*tail+g*Math.max(a-.082,0)**2,X,Y,color,fade*.82,1.16);
       dot(X,Y,1.35-k*.68,fade,j%4?'#ffeed1':color);
       if(j%11===0)pulse(X,Y,5,color,fade*.7);
       if(stage.dataset.effect==='water'&&j<21){
         const sx=x+sin(j*4+t*8)*(4+a*3),sy=h*(.575+.0083*j);
         line(sx-j*.45,sy,sx+j*.54,sy,color,fade*(.37+.18*sin(j+t*5)),1.6);
       }
     }
   }
   c.restore();
 }
 function render(time:number){
  frame=requestAnimationFrame(render);
  if(time-then<32)return;then=time;
  const t=time*.001;
  if(seed!==Number(stage.dataset.seed)){
   seed=Number(stage.dataset.seed)||0;const next=rng(seed);
   parts=Array.from({length:175},()=>[next(),next(),next(),next(),next()]);
  }
  const f=stage.dataset.effect,beat=music.paused?0:Math.exp(-loop(music.currentTime*Number(stage.dataset.bpm||75)/60)*5);
  c.clearRect(0,0,w,h);
  const wind=sin(.54*t)*12+sin(.2*t)*8;
  if(!desk&&Math.abs(tx-px)+Math.abs(ty-py)>.03){
   px+=(tx-px)*.08;py+=(ty-py)*.08;
   image.style.translate=px+'px '+py+'px';
  }
  const rain=f==='rain'||f==='window',sakura=f==='petals',autumn=f==='leaves',fall=sakura||autumn||f==='confetti',snow=f==='snow';
  if(f==='pulse')pulse(w*.67,h*.64,w*.22,'#ff685d',.04+.24*(.5+.5*cos(t*3.8))**6);
  if(f==='meteor'||f==='water'||sky)starfall(t,f==='meteor'?4.8:9.2);
  if(f==='birds'||station||f==='wind')for(let i=0;i<6;i++)bird(t,i);
  if(f==='paper')paperPlane(t);
  if(f==='window'&&desk){
    const r=surface.querySelector<HTMLElement>('.objects')?.getBoundingClientRect();
    if(r){
      const stageRect=stage.getBoundingClientRect();
      const X=(x:number)=>r.x-stageRect.x+r.width*x,Y=(y:number)=>r.y-stageRect.y+r.height*y;
      if(!surface.classList.contains('lamp-off'))pulse(X(.87),Y(.31),w*.21,'#ffb958',.16+.035*sin(t*2)+beat*.05);
      for(let i=0;i<15;i++){
       c.strokeStyle='#ffedce';c.lineWidth=1+.6*cos(i);c.globalAlpha=.045;c.beginPath();
       for(let j=0;j<=48;j++){
        const z=j/48;c.lineTo(X(.44)+sin(z*7-t*.8+i*.17)*(4+z*11)+cos(i*4)*6,Y(.645)-z*r.height*.135);
       }c.stroke();
      }
    }
  }
  if(station){pulse(w*.78,h*.45,w*.15,'#ffdc83',.08+.06*cos(t*2));}
  for(let i=0;i<parts.length;i++){
   const [u,v,d,e,b]=parts[i],z=d*d,phase=e*tau;
   if(rain){
    const x=loop(u-t*(desk?.001:.042))*w,y=loop(v+t*(desk?.17+d*.32:.72+d*.54))*h;
    if(!desk||(y<(w<h?h*.71:h*.56)&&x>w*.16&&x<w*.94)){
     line(x,y,x+(desk?.85:2.6)*(1+d),y-(11+z*25),'#d8ebff',.13+.36*b,.55+z*.93);
     if(desk&&i%3===0)dot(x,y,1.1,.34,'#daefff');
    }
   }
   if((f==='water'||f==='lantern')&&i<103){
    const lift=sin(t*1.6+phase)*2.5,x=u*w+lift*2;
    const y=(f==='water'?.57+v*.19:.785+v*.208)*h+lift;
    if((f==='water'&&u<.68&&u>.22)||(f==='lantern'&&u>.36)){
     const strength=(.5+.5*sin(phase+t*(1.3+z)))**2;
     line(x,y,x+strength*(5+12*b),y-.6,'#ffda9a',.6*strength,1.3);
    }
   }
   if(f==='lantern'&&i<10){
    const age=loop(v+t*(.024+.015*e)),x=w*(u*.82+.11)+12*cos(t*.63+phase),y=h*(.825-age*.94);
    const size=(2+z*4)*(w<600?.7:1),alpha=.81*Math.min(1,age*6,(1-age)*8);
    c.save();c.translate(x,y);c.rotate(.18*sin(phase+t));pulse(0,0,size*4.6,'#ffad49',alpha*.7);
    c.fillStyle='#ffab47';c.globalAlpha=alpha;c.beginPath();c.moveTo(-size,-size);c.quadraticCurveTo(0,-size*1.6,size,-size);c.lineTo(size*.7,size);c.lineTo(-size*.7,size);c.fill();
    dot(0,size*.58,size*.56,alpha,'#fff5c7');c.restore();
   }
   if(snow&&i<126){
     const x=u*w+sin(t*.72+phase)*18+wind*d,y=loop(v+t*(.032+z*.07))*h;
     dot(x,y,1+z*2.7,.4+b*.52,'#f2faff');
   }
   if(fall&&i<(w<600?23:47)){
     const x=loop(u+.018*t*(1+d))*w+wind*d+16*sin(t*1.55+phase),y=loop(v+t*(.048+z*.078))*h;
     const size=2.8+z*8;
     c.save();c.translate(x,y);c.rotate(t*(.85+d)+phase);c.scale(size,size*(.31+.55*Math.abs(cos(t*1.9+phase))));
     c.globalAlpha=.49+.44*b;c.fillStyle=sakura?(d>.6?'#ffe6ed':'#ffa7b9'):autumn?(b>.5?'#ffb547':'#e78735'):['#fff0aa','#ffc680','#ff8363','#d7f6ff'][i%4];
     if(f==='confetti')c.fillRect(-.5,-.25,1,.65);
     else{c.beginPath();c.moveTo(-1,0);c.bezierCurveTo(-.64,-.68,.5,-.88,1,.1);c.bezierCurveTo(.29,.59,-.24,.95,-1,0);c.fill();}
     c.restore();
   }
   if(f==='signal'&&i<30){
     const x=u*w,y=loop(v+t*(.025+z*.04))*h;
     for(let j=0;j<7;j++){c.globalAlpha=(1-j/7)*.42;c.fillStyle='#7aeaf4';c.font='12px monospace';c.fillText(String((Math.floor(t*3*b)+j+i)%2),x,y-j*13);}
   }
   if(i<56){
    const night=f==='meteor'||f==='lantern'||f==='water',star=night&&v<.55;
    const x=u*w+(star?0:sin(t*.62+phase)*(5+z*24))+(f==='wind'?wind*d*2:0);
    const y=star?v*h*.82:loop(v-t*(.009+z*.015))*h+sin(t*.44+e*8)*12;
    const a=Math.max(.01,.45+.45*sin(t*(.78+e*1.5)+phase))*(rain||snow?.36:1);
    const size=star?.6+1.25*z:.7+1.8*z;
    if(!star&&d>.57)pulse(x,y,size*4.8,'#ffe08e',a*.48);
    dot(x,y,size*(1+.18*beat),a,star?'#e7f4ff':'#ffe49b');
   }
  }
  if(wishes.length)blooms(t);
  if(active.length)unfurl(t);
  while(hits.length&&t-hits[0].t>1.75)hits.shift();
  for(const hit of hits){
    const age=Math.max(0,t-hit.t),k=age/1.75;
    c.strokeStyle='#ffedbb';c.globalAlpha=.58*(1-k)**3;c.lineWidth=1.2;c.beginPath();
    c.ellipse(hit.x,hit.y,4+age*88,(4+age*88)*(f==='water'?.42:1),0,0,tau);c.stroke();
    for(let i=0;i<19;i++){
      const a=i*2.399,r=(26+i*3.9)*(1-Math.exp(-3.2*age));
      dot(hit.x+cos(a)*r,hit.y+sin(a)*r+25*age*age-35*age,1.6*(1-k),.98*(1-k),'#ffdfa1');
    }
  }
  c.globalAlpha=1;
 }
 function refresh(){
  cancelAnimationFrame(frame);
  if(small.matches){clear();c.clearRect(0,0,w,h);image.style.removeProperty('translate');release();return;}
  if(on&&!document.hidden)frame=requestAnimationFrame(render);
 }
 const io=new IntersectionObserver(([entry])=>{on=entry.isIntersecting;refresh();});io.observe(stage);
 document.addEventListener('visibilitychange',refresh,{signal});small.addEventListener('change',refresh,{signal});
 surface.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){tx=(.5-e.clientX/w)*12;ty=(.5-e.clientY/h)*10;}},{signal});
 surface.addEventListener('pointerleave',()=>{tx=ty=0;},{signal});
 surface.addEventListener('pointerdown',e=>{
   if(small.matches||hand()==='none'||(e.target as Element).closest('a,button'))return;
   const r=canvas.getBoundingClientRect();hits.push({x:e.clientX-r.x,y:e.clientY-r.y,t:performance.now()/1000});
   if(hits.length>7)hits.shift();
 },{signal});
 signal.addEventListener('abort',()=>{clear();cancelAnimationFrame(frame);io.disconnect();obs.disconnect();},{once:true});
}
