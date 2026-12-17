// Explicit author choices win. In auto mode the long press follows the motion,
// so even two essays with the same photograph can have different interactions.
export const gestures = {
  fireworks:'放一场烟花', shower:'唤来流星雨', glow:'点亮萤火', confetti:'撒一把彩纸',
  snow:'卷起飞雪', petals:'吹散花瓣', leaves:'卷起落叶', rain:'泛起一圈雨纹',
  code:'唤醒像素', birds:'放飞归鸟', letter:'放飞纸飞机', echo:'看光波散开',
  lanterns:'放一盏河灯', none:''
} as const;
export type Gesture=keyof typeof gestures;
const defaultMotion:Record<string,Gesture>={
 water:'fireworks',meteor:'shower',wind:'birds',leaves:'leaves',window:'rain',
 lantern:'lanterns',snow:'snow',petals:'petals',birds:'birds',rain:'rain',
 glow:'glow',paper:'letter',dust:'glow',signal:'code',confetti:'confetti',pulse:'echo'
};
export function gestureFor(scene:string,effect:string,choice?:string):Gesture{
 if(choice&&choice!=='auto'){
   if(!Object.hasOwn(gestures,choice))throw new Error('请检查文章 interaction 字段 '+choice);
   return choice as Gesture;
 }
 if(effect==='glow'&&scene==='cake')return 'confetti';
 if(effect==='wind'&&(scene==='ball'||scene==='grass'))return 'confetti';
 return defaultMotion[effect]||'glow';
}
