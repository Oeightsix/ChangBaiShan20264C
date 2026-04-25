// 占位数据：真实建筑名称 + 合理的朝代/地理/类型分布
// 真实数据接入时只需替换此文件
window.BUILDING_DATA = (function() {
  const types = ['民居', '官府', '皇宫', '桥梁'];
  const dynasties = [
    { name: '春秋战国', short: '春秋', start: -770, end: -221, weight: 2 },
    { name: '秦汉', short: '汉', start: -221, end: 220, weight: 5 },
    { name: '魏晋南北朝', short: '魏晋', start: 220, end: 589, weight: 4 },
    { name: '隋唐', short: '唐', start: 581, end: 907, weight: 12 },
    { name: '五代十国', short: '五代', start: 907, end: 979, weight: 3 },
    { name: '宋', short: '宋', start: 960, end: 1279, weight: 18 },
    { name: '辽金', short: '辽金', start: 916, end: 1234, weight: 6 },
    { name: '元', short: '元', start: 1271, end: 1368, weight: 8 },
    { name: '明', short: '明', start: 1368, end: 1644, weight: 22 },
    { name: '清', short: '清', start: 1644, end: 1911, weight: 28 },
  ];
  // 省份及大致经纬度（用于地图绘制，简化坐标系）
  const provinces = [
    { name: '北京', x: 0.66, y: 0.30, weight: { 民居: 8, 官府: 12, 皇宫: 18, 桥梁: 4 } },
    { name: '河北', x: 0.62, y: 0.34, weight: { 民居: 6, 官府: 5, 皇宫: 2, 桥梁: 6 } },
    { name: '山西', x: 0.55, y: 0.36, weight: { 民居: 14, 官府: 8, 皇宫: 1, 桥梁: 3 } },
    { name: '陕西', x: 0.48, y: 0.45, weight: { 民居: 6, 官府: 7, 皇宫: 12, 桥梁: 2 } },
    { name: '河南', x: 0.56, y: 0.45, weight: { 民居: 5, 官府: 6, 皇宫: 8, 桥梁: 4 } },
    { name: '山东', x: 0.65, y: 0.42, weight: { 民居: 5, 官府: 4, 皇宫: 1, 桥梁: 3 } },
    { name: '江苏', x: 0.69, y: 0.50, weight: { 民居: 10, 官府: 8, 皇宫: 4, 桥梁: 12 } },
    { name: '浙江', x: 0.72, y: 0.55, weight: { 民居: 12, 官府: 5, 皇宫: 1, 桥梁: 18 } },
    { name: '安徽', x: 0.64, y: 0.52, weight: { 民居: 18, 官府: 4, 皇宫: 0, 桥梁: 6 } },
    { name: '福建', x: 0.68, y: 0.66, weight: { 民居: 14, 官府: 3, 皇宫: 0, 桥梁: 8 } },
    { name: '江西', x: 0.62, y: 0.60, weight: { 民居: 8, 官府: 3, 桥梁: 5, 皇宫: 0 } },
    { name: '湖北', x: 0.55, y: 0.55, weight: { 民居: 6, 官府: 4, 皇宫: 1, 桥梁: 4 } },
    { name: '湖南', x: 0.53, y: 0.62, weight: { 民居: 7, 官府: 3, 皇宫: 0, 桥梁: 5 } },
    { name: '广东', x: 0.58, y: 0.74, weight: { 民居: 6, 官府: 3, 皇宫: 0, 桥梁: 4 } },
    { name: '四川', x: 0.40, y: 0.58, weight: { 民居: 8, 官府: 4, 皇宫: 1, 桥梁: 6 } },
    { name: '云南', x: 0.36, y: 0.72, weight: { 民居: 6, 官府: 2, 皇宫: 0, 桥梁: 4 } },
    { name: '甘肃', x: 0.38, y: 0.40, weight: { 民居: 4, 官府: 3, 皇宫: 0, 桥梁: 2 } },
    { name: '贵州', x: 0.45, y: 0.68, weight: { 民居: 5, 官府: 2, 皇宫: 0, 桥梁: 3 } },
    { name: '辽宁', x: 0.74, y: 0.25, weight: { 民居: 3, 官府: 3, 皇宫: 4, 桥梁: 2 } },
  ];

  // 真实建筑名作为种子
  const seeds = {
    皇宫: ['故宫太和殿','故宫乾清宫','故宫养心殿','沈阳故宫','颐和园佛香阁','圆明园','大明宫遗址','未央宫','阿房宫遗址','华清宫','大雁塔下殿','明长陵','清东陵','清西陵','北海团城','承德避暑山庄','普陀宗乘之庙','须弥福寿庙'],
    官府: ['平遥县衙','内乡县衙','直隶总督署','两江总督署','曲阜衍圣公府','开封府','南京江南贡院','北京国子监','文庙大成殿','岱庙','武侯祠','韩城文庙','保国寺','正定隆兴寺','登封观星台','应县木塔','独乐寺观音阁','晋祠圣母殿'],
    民居: ['乔家大院','王家大院','常家庄园','曹家大院','渠家大院','皇城相府','党家村','西递宏村','南屏村','呈坎村','棠樾牌坊群','婺源汪口','永定土楼承启楼','华安二宜楼','南靖田螺坑','永定振成楼','开平碉楼','四川宝箴塞','贵州肇兴侗寨鼓楼','丽江木府','喀什高台民居','新疆吐峪沟','陕北窑洞张家村','北京四合院恭王府','苏州拙政园','留园','网师园','沧浪亭','狮子林','耦园','艺圃'],
    桥梁: ['赵州桥','卢沟桥','永通桥','洛阳桥','安平桥','广济桥','五亭桥','枫桥','宝带桥','吴江长桥','普济桥','八字桥','永济桥','拱宸桥','广济长桥','灞桥','十字桥','龙津风雨桥','程阳风雨桥','姊妹桥','双龙桥','西山喜洲','永济渠桥','汉白玉桥']
  };

  function pickDynasty(rand) {
    const total = dynasties.reduce((s, d) => s + d.weight, 0);
    let r = rand() * total;
    for (const d of dynasties) {
      r -= d.weight;
      if (r <= 0) return d;
    }
    return dynasties[dynasties.length - 1];
  }

  // 简易确定性 PRNG，保证每次刷新数据稳定
  let seed = 20251025;
  function rand() {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  }

  const items = [];
  let id = 0;
  for (const prov of provinces) {
    for (const type of types) {
      const count = prov.weight[type] || 0;
      const seedNames = seeds[type];
      for (let i = 0; i < count; i++) {
        const dyn = pickDynasty(rand);
        const year = Math.floor(dyn.start + rand() * (dyn.end - dyn.start));
        const name = seedNames[(id + i) % seedNames.length];
        // 散点偏移
        const ox = (rand() - 0.5) * 0.04;
        const oy = (rand() - 0.5) * 0.04;
        items.push({
          id: id++,
          name: name + (i > 0 ? '·' + ['东','西','南','北','上','下','内','外'][i % 8] + '院' : ''),
          type,
          dynasty: dyn.short,
          dynastyFull: dyn.name,
          year,
          province: prov.name,
          x: prov.x + ox,
          y: prov.y + oy,
          // 材料: 木/石/混合
          material: type === '桥梁' ? (rand() > 0.3 ? 'stone' : 'wood') :
                    type === '皇宫' ? (rand() > 0.7 ? 'stone' : 'wood') :
                    rand() > 0.85 ? 'stone' : 'wood',
          scale: 0.6 + rand() * 0.6,
        });
      }
    }
  }

  return {
    items,
    types,
    dynasties,
    provinces,
    total: items.length
  };
})();
