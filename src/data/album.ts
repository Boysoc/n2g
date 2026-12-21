import {gestureFor} from './interactions';
import modelY from '../assets/posts/optimized/model-y.webp';
import { records } from './records';
import { getPublishedPosts, getPostPath, cleanExcerpt, type PostEntry } from '../utils/posts';
import { createHash } from 'node:crypto';

// Illustration, motion, orchestration and a short title belong to the article, not its place in the list.
const scenes = {
  river: ['water','piano','晚风'], stars: ['meteor','celesta','星夜'], grass: ['wind','guitar','夏日'],
  station: ['leaves','guitar','归途'], study: ['window','piano','灯下'], town: ['lantern','harp','灯火'],
  snow:['snow','celesta','落雪'], spring:['petals','harp','花期'], drive:['birds','guitar','公路'],
  midnight:['rain','rhodes','深夜'], cake:['glow','celesta','烛光'], campus:['paper','piano','旧课桌'],
  letter:['paper','harp','信笺'], cinema:['rain','rhodes','雨巷'], desktop:['dust','guitar','磁盘'],
  code:['signal','rhodes','键盘'],game:['signal','celesta','像素'],lotto:['glow','rhodes','数字'],
  stadium:['confetti','guitar','看台'],ball:['wind','guitar','草地'],peak:['birds','harp','远山'],
  dream:['meteor','celesta','梦境']
} as const;
type Scene = keyof typeof scenes;
const themes:Record<string,[Scene,string,string?]> = {
  'changning-earthquake-warning':['midnight','警报之后','pulse'],
  'meteor-shower-night':['stars','山顶的四点钟'],
  'unplanned-birthday':['cake','吹熄蜡烛以前'],
  '2034cup-kilian':['ball','十一岁的逆风'],
  worldcup:['grass','放学后的球场'],
  riverside:['river','嘉陵江晚风'],
  'ai-football-pals':['stadium','看台上的晚风','glow'],
  'npm-ci-lockfile-postmortem':['desktop','清晨六点','dust'],
  'fortune-telling':['code','命运的随机数','meteor'],
  stars:['dream','没有流星的夜晚'],
  youtongxiaole:['cinema','天亮前的街角'],
  '2025-08-23':['lotto','十六次心跳','confetti'],
  '2025-08-11':['game','玛法来信','paper'],
  '2025-07-26':['code','回车键的夏天'],
  typecho2astro:['desktop','搬家的星期二','signal'],
  ziyouboke:['town','不期而遇的自由','water'],
  '2025-06-15':['study','第一行问候','dust'],
  'model-y-dream-car':['drive','等风开过山口'],
  '2025-05-30':['spring','途经你的花期'],
  'investment-ten-years':['peak','慢慢长成的树','leaves'],
  '2020-05-20':['peak','只身向远方'],
  zucailumanmanbijibunengwang:['ball','草稿本上的赛季','paper'],
  'time-to-end-and-begin':['station','告别的站台'],
  aobuqiye:['study','唱针划过午夜'],
  shimian:['midnight','失眠的人听见雨'],
  emengyibanquexiwangzhishigeemeng:['dream','梦醒的缝隙','rain'],
  shijidazhan:['stadium','两种颜色的夜'],
  'solo-trip':['station','一个人的车票','birds'],
  '2013-10-26':['desktop','敲开一扇小窗'],
  jiaxiao:['drive','第一次握住方向盘','wind'],
  suisuiyu:['letter','写于十二月','snow'],
  yangguangxiadezhuimengren:['campus','阳光下的影子','leaves'],
  shiwangdebisaishangxindecaimin:['stadium','终场的哨音','rain'],
  kanqiushiyizhongxinliboyitebieshimailezuqiucaipiaoderen:['ball','九十分钟的悬念','glow'],
  '2012-08-03':['campus','大学城的梦','meteor'],
  naxiechunzhendewangshi:['letter','雨落在旧信上','rain'],
  'qzone-2011-06-21':['dream','六月的白纸船','water'],
  '2011-01-29':['letter','从第一页写起'],
  'pjblog-2007-03-17':['code','十七日的光标','pulse'],
  'pjblog-2007-03-16':['desktop','在样式表里','rain'],
  'pjblog-2007-03-04':['peak','山里来了一阵风','wind'],
  'pjblog-2007-03-01':['spring','又是一年花开','birds'],
  'pjblog-2006-07-23':['cinema','七月未央','leaves'],
  'qzone-2005-12-18':['snow','银色十二月'],
  'qzone-2005-06-09':['lotto','去罗马的约定','paper']
};
// Secondary paintings let articles share a musical style without sharing a cover.
const editions:Record<string,string>={
 'ai-football-pals':'football-pals',
 'npm-ci-lockfile-postmortem':'bedside',
 'changning-earthquake-warning':'alert','2034cup-kilian':'kid',zucailumanmanbijibunengwang:'boots',
 shiwangdebisaishangxindecaimin:'aftergame','2011-01-29':'diary',naxiechunzhendewangshi:'memory',
 '2012-08-03':'college','2025-05-30':'crossing','investment-ten-years':'tree','pjblog-2007-03-04':'gale',
 'solo-trip':'trip','pjblog-2006-07-23':'july','qzone-2011-06-21':'ship',emengyibanquexiwangzhishigeemeng:'maze',
 'qzone-2005-06-09':'rome','fortune-telling':'oracle',typecho2astro:'disk','pjblog-2007-03-16':'monitor',
 '2025-06-15':'hosting','pjblog-2007-03-17':'console'
};
const nav = [
 ['_archive','station','时光列车','文章归档','/archives/'],
 ['_about','study','写给窗外的雨','关于 Xio','/about/'],
 ['_friends','town','隔岸的灯','友情链接','/links/']
] as const;
const rules:[RegExp,Scene][]=[
 [/地震|预警|震感|悼念|离世|祭奠/,'midnight'],[/落雪|雪|冰川|冬日|冰封|冬季|圣诞/,'snow'],[/流星|银河|星空|天文|星座/,'stars'],
 [/生日|蛋糕|宴会|聚会|聚餐/,'cake'],[/世界杯|看球|欧冠|联赛|足球比赛|足彩/,'stadium'],
 [/足球|踢球|球场|球迷/,'ball'],[/信件|一封|来信|书信|寄给/,'letter'],[/花开|樱花|春|花海/,'spring'],
 [/细雨|下雨|雨夜|雨天|失眠|通宵|熬夜/,'midnight'],[/火车|动车|高铁|车站|回家|离别/,'station'],
 [/公路|自驾|汽车|开车|驾照/,'drive'],[/山顶|高原|云海|爬山|旅行|徒步|日出|独行/,'peak'],
 [/江|河畔|沿岸|湖边|夕阳|晚霞|日落/,'river'],[/梦见|做梦|梦境/,'dream'],[/同学|学校|大学|校园|毕业/,'campus'],
 [/电影|街角|街头|小巷|散步/,'cinema'],[/游戏|电竞|像素/,'game'],[/旧电脑|旧时|以前|早年|怀旧/,'desktop'],
 [/技术|代码|开源|程序|astro|php|github|软件|前端|编程|开发|网站|ai\b/i,'code'],
 [/朋友|古镇|古城|灯火|夜景/,'town'],[/随笔|日记|笔记|写作|博客|深夜/,'study']
];
// Similar subjects can draw different covers, while every article keeps the same
// illustration if another post is published or moved in the chronological list.
const variations:Partial<Record<Scene,string[]>>={
  station:['station','trip'],letter:['letter','memory','diary'],campus:['campus','college'],
  peak:['peak','gale','tree'],code:['code','console','monitor'],dream:['dream','ship','maze'],
  desktop:['desktop','disk','hosting'],ball:['ball','boots','kid'],stadium:['stadium','aftergame'],
  study:['study','diary'],cinema:['cinema','july'],spring:['spring','crossing']
};
function guess(p:PostEntry):Scene {
  for(const s of [p.data.title,[...p.data.tags,...p.data.categories].join(' '),p.data.description,(p.body||'').slice(0,480)]){
    const match=rules.find(([rx])=>rx.test(s));if(match)return match[1];
  }
  return (['snow','study','spring','spring','river','grass','stars','river','drive','station','letter','snow'] as Scene[])[p.data.pubDate.getUTCMonth()];
}
function media(s?:string){
  if(!s)return undefined;
  if(!/^(\/(?!\/)|https:\/\/)/.test(s)||/["\\<>\n\r]/.test(s)) throw Error('插画和音乐请使用 / 开头的站内路径或 HTTPS 地址。');
  return s;
}
export const effects = ['water','meteor','wind','leaves','window','lantern','snow','petals','birds','rain','glow','paper','dust','signal','confetti','pulse'];
export function identify(slug:string, scene:Scene, name:string, title:string,path:string,motion?:string,post?:PostEntry){
  const data=post?.data;
  if(data?.scene){
    if(!Object.hasOwn(scenes,data.scene))throw Error(slug+' 的 scene 不是可用场景');
    scene=data.scene as Scene;motion=undefined;
  }
  const [fx,voice]=scenes[scene];
  const effect=data?.motion||motion||fx;
  if(!effects.includes(effect))throw Error(slug+' 的 motion 不是可用动效');
  const gesture=gestureFor(scene,effect,data?.interaction);
  const original=records.find(r=>r.slug===slug);
  const hash=createHash('sha256').update(slug+'|'+scene+'|'+effect+'|'+(data?.tempo||'')).digest('hex').slice(0,16);
  const seed=parseInt(hash.slice(0,8),16);
  const bpm=data?.tempo||({guitar:88,celesta:65,rhodes:73,piano:75,harp:71}[voice]+(seed%13)-6);
  const chosen=media(data?.soundtrack);
  const fixed=original&&!data?.tempo&&!data?.scene&&!data?.motion?original:undefined;
  const generated=!chosen&&!fixed;
  const audio=chosen||(fixed?'/river/audio/'+fixed.art+'.mp3':'/score/'+hash+'.mp3');
  const supplied=data?.heroImage||data?.cardImage;
  const override=media(data?.sceneImage)||(!Object.hasOwn(themes,slug)&&!data?.scene&&(typeof supplied==='string'?media(supplied):supplied?.src))||'';
  const options=post&&!data?.scene&&!Object.hasOwn(themes,slug)?variations[scene]:undefined;
  const paint=options?options[seed%options.length]:(!data?.scene && Object.hasOwn(editions,slug))?editions[slug]:scene;
  const custom=override||(slug==='model-y-dream-car'&&!data?.scene?modelY.src:'');
  const art=custom||'/river/art/'+paint+'.webp';
  const thumb=custom||'/river/art/'+paint+'-small.webp';
  const portrait=!custom&&['river','stars','grass','football-pals','bedside'].includes(paint)?'/river/art/'+paint+'-portrait.webp':'';
  const hue=custom||original||portrait||!post?0:(seed%25)-12;
  return {slug,scene,gesture,featured:data?.featured??false,sceneName:scenes[scene][2],song:data?.trackName||name,title,path,effect,voice,hash,seed,bpm,generated,audio,art,thumb,hue,portrait,
    date:data?.pubDate.toISOString().slice(0,10).replaceAll('-','.')||'',
    category:data?.categories[0]||'随笔',quote:post?cleanExcerpt(data?.description||data?.excerpt||post.body||'',61):'',
    duration:chosen?0:fixed?.duration||Math.round(80*60/bpm+5)};
}
export function scoreFor(p:PostEntry){
  const theme=Object.hasOwn(themes,p.id)?themes[p.id]:undefined;
  const key=theme?.[0]||guess(p);
  return identify(p.id,key,theme?.[1]||p.data.title,p.data.title,getPostPath(p),theme?.[2],p);
}
export async function album(){
  const posts=await getPublishedPosts();
  const items=posts.map(scoreFor);
  const first=items.filter(d=>d.featured).slice(0,3);
  return [...first,...items.filter(x=>!first.includes(x)),...nav.map(([id,key,song,title,path])=>identify(id,key,song,title,path))];
}
export type Score = ReturnType<typeof scoreFor>;
