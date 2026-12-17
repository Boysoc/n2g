/** Classic shelf. The latest shelf is automatically assembled from published articles. */
export const records = [
  {
    slug: 'riverside', art: 'river', song: '嘉陵江晚风', duration: 82, section: '生活随笔',
    scene: '江岸黄昏', instrument: '钢琴',
    alt: '嘉陵江暮色中，一个戴耳机的青年和橘猫并肩坐在山坡上。',
    lines: ['江风替我说了'],
    quote: ['嘉陵江在这里拐出一道温柔的弯，', '风从对岸山影里吹过来，带着潮润的草木气息。'],
  },
  {
    slug: 'meteor-shower-night', art: 'stars', song: '山顶的四点钟', duration: 92, section: '夏夜随笔',
    scene: '山间星夜', instrument: '八音盒',
    alt: '四个朋友在汽车旁仰望星空，流星划过山顶。',
    lines: ['凌晨，我们一起', '去看了场流星雨'],
    quote: ['这样的天象以后还会有，我应该也会再看。', '可这一晚很难重来。'],
  },
  {
    slug: 'worldcup', art: 'grass', song: '放学后的球场', duration: 92, section: '足球往事',
    scene: '夏日球场', instrument: '木吉他',
    alt: '夕阳照亮足球场，一个青年踩着足球望向远处的球门。',
    lines: ['坐在时间的另一边'],
    quote: ['世界杯没有变，足球也没有离开。', '只是当年电视机前那个少年，已经坐到了时间的另一边。'],
  },
] as const;
