import React, { useState, useEffect } from 'react';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Sector, ComposedChart, Bar, Line, Area,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, Clock, ArrowRight } from 'lucide-react';

// ================= Data for Dashboard =================
const TICKER_NEWS = [
  "【营造小识】「斗栱」：中国古建特有之构件，位于柱网之上，起承重、出挑与防震作用。",
  "【营造小识】「榫卯」：不用钉子，利用木件凹凸结构相连接，体现古人天人合一之智慧。",
  "【营造小识】「穿斗式」：一种木构架形式，多见于江南及西南，以柱直接承檩，防震极佳。",
  "【营造小识】「抬梁式」：北方多用此法，柱上架梁，梁上发戗，宏伟庄重，适用于宫殿。",
  "【营造小识】「飞檐」：屋顶转角处翘起之形，如飞鸟展翅，增添建筑之灵动与美感。",
  "【营造小识】「雀替」：置于梁柱交接处，既能缩短梁的跨度，又具丰满的雕刻装饰之美。"
];

const DOUGONG_EVOLUTION = [
  { dynasty: '唐代', ratio: 35, spread: 2.2, desc: '雄大出跳，结构关键' },
  { dynasty: '辽宋', ratio: 25, spread: 1.6, desc: '柔和绚丽，尺度变小' },
  { dynasty: '金元', ratio: 18, spread: 1.3, desc: '简略粗犷，减柱造' },
  { dynasty: '明代', ratio: 12, spread: 0.9, desc: '装饰渐增，结构衰退' },
  { dynasty: '清代', ratio: 8,  spread: 0.5, desc: '科条繁琐，纯为装饰' },
];

const ARTISAN_SCHOOLS = [
  { subject: '大木构法', 样式雷: 100, 香山帮: 85, 晋系匠: 80 },
  { subject: '小木雕花', 样式雷: 85, 香山帮: 100, 晋系匠: 80 },
  { subject: '窑作砖雕', 样式雷: 80, 香山帮: 70, 晋系匠: 100 },
  { subject: '石作技艺', 样式雷: 90, 香山帮: 75, 晋系匠: 85 },
  { subject: '彩画装折', 样式雷: 100, 香山帮: 90, 晋系匠: 75 },
  { subject: '礼制规格', 样式雷: 100, 香山帮: 85, 晋系匠: 70 },
];

const COLORS: Record<string, string> = {
  '民居': '#b22222',
  '官府': '#4a5d4e',
  '桥梁': '#7b8a80',
  '皇宫': '#2a2a2a'
};

const CATEGORIES = [
  { name: '传统民居', value: 274, fill: '#b22222', desc: '各地乡土宅第院落', region: '广泛分布' },
  { name: '古典桥梁', value: 88, fill: '#7b8a80', desc: '单孔石拱与联拱长桥', region: '吴越江南、巴蜀西南等' },
  { name: '威严官府', value: 51, fill: '#4a5d4e', desc: '州府县衙与学政考棚', region: '中州楚地、晋陕高地等' },
  { name: '昔日皇宫', value: 20, fill: '#2a2a2a', desc: '皇家最高等级榫卯形制', region: '京畿重地、西藏等' },
];

const STATS = [
  { label: '收录古建数据', value: '433', unit: '处', color: '#b22222' },
  { label: '涵盖历史朝代', value: '6', unit: '个', color: '#4a5d4e' },
  { label: '重要结构类型', value: '4', unit: '类', color: '#d48d3f' },
  { label: '经典营造流派', value: '3', unit: '派', color: '#2a2a2a' },
];

const ROOF_WORD_ROWS = [
  [
    { text: '鸱吻', size: 16, color: '#2a2a2a', opacity: 0.7, weight: 600 },
    { text: '正脊', size: 30, color: '#b22222', opacity: 1, weight: 900 },
    { text: '宝顶', size: 16, color: '#2a2a2a', opacity: 0.7, weight: 600 },
  ],
  [
    { text: '歇山顶', size: 20, color: '#4a5d4e', opacity: 0.9, weight: 700 },
    { text: '斗栱', size: 36, color: '#b22222', opacity: 1, weight: 900 },
    { text: '庑殿', size: 22, color: '#2a2a2a', opacity: 0.8, weight: 700 },
  ],
  [
    { text: '悬山', size: 18, color: '#b22222', opacity: 0.7, weight: 600 },
    { text: '榫卯', size: 42, color: '#d48d3f', opacity: 1, weight: 900 },
    { text: '卷棚', size: 20, color: '#2a2a2a', opacity: 0.8, weight: 700 },
    { text: '硬山', size: 18, color: '#4a5d4e', opacity: 0.8, weight: 600 },
  ],
  [
    { text: '雀替', size: 20, color: '#2a2a2a', opacity: 0.7, weight: 600 },
    { text: '琉璃瓦', size: 24, color: '#d48d3f', opacity: 0.9, weight: 800 },
    { text: '脊兽', size: 28, color: '#4a5d4e', opacity: 1, weight: 800 },
    { text: '藻井', size: 24, color: '#b22222', opacity: 0.9, weight: 700 },
    { text: '须弥座', size: 18, color: '#2a2a2a', opacity: 0.8, weight: 600 },
  ],
  [
    { text: '穿斗', size: 20, color: '#4a5d4e', opacity: 0.8, weight: 700 },
    { text: '月梁', size: 24, color: '#2a2a2a', opacity: 0.9, weight: 700 },
    { text: '大木作', size: 32, color: '#b22222', opacity: 1, weight: 900 },
    { text: '额枋', size: 22, color: '#d48d3f', opacity: 0.9, weight: 800 },
    { text: '抬梁', size: 22, color: '#2a2a2a', opacity: 0.8, weight: 700 },
  ],
  [
    { text: '飞檐', size: 20, color: '#b22222', opacity: 0.9, weight: 800, rotate: -15, translateY: -6 },
    { text: '减柱造', size: 18, color: '#2a2a2a', opacity: 0.7, weight: 600 },
    { text: '抱鼓石', size: 18, color: '#4a5d4e', opacity: 0.8, weight: 600 },
    { text: '阑额', size: 20, color: '#d48d3f', opacity: 0.8, weight: 700 },
    { text: '移柱造', size: 18, color: '#2a2a2a', opacity: 0.7, weight: 600 },
    { text: '翘角', size: 20, color: '#b22222', opacity: 0.9, weight: 800, rotate: 15, translateY: -6 },
  ],
];

const TECHNIQUES = [
  { name: '减柱造', desc: '金元时期减少内部柱子的特有作法' },
  { name: '飞檐翘角', desc: '屋角向上翘起，身如飞鸟' },
  { name: '藻井', desc: '高级殿堂内部穹窿状天花装饰' },
  { name: '移柱造', desc: '依据空间形态灵活改变柱网布局' },
  { name: '生起侧脚', desc: '柱高中心向外递增并向内倾斜' },
  { name: '推山收山', desc: '庑殿与歇山顶脊线调整之法' },
  { name: '雀替', desc: '梁柱相交处的三角形支撑装饰' },
  { name: '彻上明造', desc: '室内不设天花，暴露屋架结构' },
];

// ================= UI Components =================

const TradCorner = ({ position }: { position: string }) => {
  let styleLine = "";
  if (position === 'tl') styleLine = "top-0 left-0 border-t-[2px] border-l-[2px]";
  if (position === 'tr') styleLine = "top-0 right-0 border-t-[2px] border-r-[2px]";
  if (position === 'bl') styleLine = "bottom-0 left-0 border-b-[2px] border-l-[2px]";
  if (position === 'br') styleLine = "bottom-0 right-0 border-b-[2px] border-r-[2px]";

  return <div className={`absolute w-3 h-3 border-[#b22222]/40 ${styleLine}`} />
}

const BlockTitle = ({ title }: { title: string }) => (
  <div className="flex items-center gap-2 pb-2 mb-3 border-b border-[#2a2a2a]/10 shrink-0 relative">
    <div className="w-1.5 h-1.5 rotate-45 bg-[#b22222]" />
    <h3 className="font-serif font-bold text-[15px] tracking-[0.1em] text-[#2a2a2a]">{title}</h3>
    <div className="absolute right-0 bottom-2 text-[#b22222]/20 text-[10px] tracking-widest font-serif border border-[#b22222]/15 px-1 py-0.5 transform -rotate-[5deg] select-none pointer-events-none">
      营造印
    </div>
  </div>
);

const NarrativeAndKnowledgeModule = () => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % TICKER_NEWS.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="bg-white/40 border border-[#2a2a2a]/10 p-4 xl:p-5 relative font-serif flex flex-col shadow-sm hover:shadow-md transition-shadow">
      <TradCorner position="tl" />
      <TradCorner position="tr" />
      <TradCorner position="bl" />
      <TradCorner position="br" />

      <div className="absolute right-4 top-4 text-8xl font-serif text-[#b22222]/5 select-none pointer-events-none">源</div>
      <div className="absolute right-4 bottom-4 text-7xl font-serif text-[#b22222]/5 select-none pointer-events-none">微</div>

      {/* 模块标题与闪烁指示器（合并了原来的顶部闪烁效果） */}
      <div className="flex items-center justify-between border-b border-[#2a2a2a]/10 pb-2 mb-3 shrink-0">
        <h3 className="text-lg xl:text-xl font-bold text-[#b22222] tracking-widest flex items-center gap-2">
          <BookOpen className="w-5 h-5" />
          造物纪略
        </h3>
        <div className="flex items-center gap-2 bg-[#f7f2e7] px-2 py-1 border border-[#2a2a2a]/10">
          <div className="w-1.5 h-1.5 rounded-full bg-[#b22222] animate-pulse shadow-[0_0_4px_#b22222]" /> 
          <span className="text-[10px] text-[#2a2a2a]/70 font-bold tracking-widest">系统实时互联</span>
        </div>
      </div>

      {/* 上半部分：引言介绍 */}
      <div className="text-[13px] xl:text-[14px] text-[#2a2a2a]/85 leading-[2.2] tracking-widest text-justify relative z-10 shrink-0">
        <p className="indent-8 mb-2">
          溯源华夏古建，取木石之精气，立规制之法度。本卷宗专门收录<span className="text-[#b22222] font-bold mx-1">1911年（清宣统三年）</span>之前的中国传统建筑遗存。
        </p>
        <p className="indent-8">
          全卷跨越两千载时光，汇聚海内古建名构四百三十三处。上登九重皇宫，次及礼序官府；下纳风土民居，越水天畅达古桥。摒弃繁复之语，以雅正之姿，一览东方木构的千载演进与力学之美。
        </p>
      </div>

      {/* 分割线 */}
      <div className="w-full text-center my-4 relative shrink-0">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-dashed border-[#2a2a2a]/20"></div>
        </div>
        <span className="relative bg-[#f7f2e7] px-3 text-[10px] tracking-widest text-[#2a2a2a]/50 font-bold">每日营造微言</span>
      </div>

      {/* 下半部分：动态变动知识点 */}
      <div className="relative flex flex-col justify-center min-h-[60px] z-10 shrink-0">
         <div className="w-full flex items-center">
           <AnimatePresence mode="wait">
             <motion.div 
               key={index}
               initial={{ opacity: 0, x: -10 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: 10 }}
               transition={{ duration: 0.6 }}
               className="text-[14px] xl:text-[15px] text-[#4a5d4e] font-bold leading-relaxed text-justify tracking-wide px-2 border-l-2 border-[#4a5d4e]/30"
             >
               {TICKER_NEWS[index]}
             </motion.div>
           </AnimatePresence>
         </div>
         <div className="mt-4 flex gap-2 items-center justify-center z-10 shrink-0">
          {TICKER_NEWS.map((_, i) => (
            <div key={i} className={`w-1.5 h-1.5 rotate-45 transition-all duration-500 ${i === index ? 'bg-[#4a5d4e] scale-125' : 'bg-[#2a2a2a]/10'}`} />
          ))}
        </div>
      </div>
    </div>
  );
};

const StaticPieChart = () => {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie 
          data={CATEGORIES} 
          dataKey="value" 
          nameKey="name" 
          cx="50%" cy="50%" 
          innerRadius="42%" 
          outerRadius="62%" 
          stroke="#f7f2e7" strokeWidth={2}
          isAnimationActive={false}
          labelLine={false}
          label={(props: any) => {
            const RADIAN = Math.PI / 180;
            const { cx, cy, midAngle, outerRadius, fill, payload, percent, value } = props;
            const sin = Math.sin(-RADIAN * midAngle);
            const cos = Math.cos(-RADIAN * midAngle);
            const isLeft = cos < 0;
            const isBridge = payload.name === '古典桥梁';
            
            // 针对左侧标签加长引线，避免重叠并填补空白
            const extendFactor = isLeft ? (isBridge ? 55 : 45) : 16;
            const lineExtend = isLeft ? (isBridge ? 110 : 35) : 12;

            const sx = cx + (outerRadius + 4) * cos;
            const sy = cy + (outerRadius + 4) * sin;
            const mx = cx + (outerRadius + extendFactor) * cos;
            const my = cy + (outerRadius + extendFactor) * sin + (isBridge ? -20 : 0);
            const ex = mx + (isLeft ? -1 : 1) * lineExtend;
            const ey = my;
            const textAnchor = isLeft ? 'end' : 'start';

            return (
              <g>
                <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={fill} fill="none" strokeWidth={1.5} opacity={0.6} />
                <circle cx={ex} cy={ey} r={3} fill={fill} stroke="none" />
                <text x={ex + (isLeft ? -1 : 1) * 8} y={ey - 16} textAnchor={textAnchor} fill="#2a2a2a" fontFamily="Noto Serif SC" fontWeight={700} fontSize={13}>
                  {payload.name}
                </text>
                <text x={ex + (isLeft ? -1 : 1) * 8} y={ey} textAnchor={textAnchor} fill="#b22222" fontFamily="Noto Serif SC" fontWeight={600} fontSize={11}>
                  共 {value} 处 ({(percent * 100).toFixed(1)}%)
                </text>
                <text x={ex + (isLeft ? -1 : 1) * 8} y={ey + 14} textAnchor={textAnchor} fill="#2a2a2a" opacity={0.8} fontFamily="Noto Serif SC" fontWeight={600} fontSize={10}>
                  {payload.desc}
                </text>
              </g>
            );
          }}
        >
          {CATEGORIES.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.fill} />
          ))}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  );
};

const DougongTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    // payload[0] has 'ratio', payload[1] has 'spread'
    const ratioData = payload.find((p: any) => p.dataKey === 'ratio');
    const spreadData = payload.find((p: any) => p.dataKey === 'spread');
    const data = payload[0].payload;
    return (
      <div className="bg-gradient-to-br from-[#f7f2e7] to-[#e8e2d4] p-3 border border-[#2a2a2a]/20 shadow-lg relative overflow-hidden" style={{ fontFamily: 'Noto Serif SC' }}>
        <div className="text-[13px] font-bold text-[#b22222] mb-2 pb-1 border-b border-[#2a2a2a]/10 relative z-10">{label}</div>
        <div className="text-[11px] font-bold text-[#2a2a2a] mb-1 relative z-10">
          斗栱占柱高比例: <span className="text-[#4a5d4e]">{ratioData?.value}%</span>
        </div>
        <div className="text-[11px] font-bold text-[#2a2a2a] mb-2">
          平均出跳总幅度: <span className="text-[#d48d3f]">{spreadData?.value}m</span>
        </div>
        <div className="text-[10px] text-[#2a2a2a]/70 font-sans italic max-w-[140px] leading-relaxed">
          "{data.desc}"
        </div>
      </div>
    );
  }
  return null;
};

// ================= Main App =================

export default function App() {
  const [time, setTime] = useState(new Date());
  const openMuseum = () => {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'ENTER_MUSEUM' }, '*');
      return;
    }
    window.location.href = '/platform/museum';
  };

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="h-[100vh] w-[100vw] bg-[#f7f2e7] overflow-hidden flex flex-col lattice-bg text-[#2a2a2a] box-border relative">
      <div className="paper-texture" />
      
      {/* 顶部页眉 */}
      <header className="h-[70px] shrink-0 border-b border-[#2a2a2a]/10 flex justify-between items-center px-8 z-20 bg-white/40 shadow-sm relative">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 border-2 border-[#b22222] bg-[#b22222] flex items-center justify-center relative rounded-sm shadow-sm overflow-hidden">
             <div className="absolute inset-0 border border-white/20 m-0.5" />
             <span className="font-serif text-[#f7f2e7] font-bold text-2xl tracking-tighter" style={{ textShadow: '1px 1px 0 rgba(0,0,0,0.2)' }}>筑</span>
             <div className="absolute top-0 right-0 w-2 h-2 border-b border-l border-white/30" />
             <div className="absolute bottom-0 left-0 w-2 h-2 border-t border-r border-white/30" />
          </div>
        </div>

        <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center pointer-events-none">
          <h1 className="font-serif text-xl xl:text-2xl font-bold tracking-[0.25em] text-[#2a2a2a] text-center">
            建筑遗产数据大观
          </h1>
          <p className="text-[10px] font-serif tracking-[0.3em] text-[#b22222] mt-1 opacity-80 font-bold text-center">
            千年营造时空图谱与样式编目
          </p>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex flex-col text-right justify-center border-r border-[#2a2a2a]/20 pr-6">
             <span className="font-serif font-bold text-[16px] tracking-wider text-[#2a2a2a] leading-none mb-1 flex items-center justify-end gap-2">
               <Clock className="w-4 h-4 text-[#b22222]" />
               {time.toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit', second:'2-digit' })}
             </span>
             <span className="text-[11px] font-serif text-[#2a2a2a]/70 tracking-widest">
               {time.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })} · 图谱统汇
             </span>
          </div>
          <button
            onClick={openMuseum}
            className="bg-[#f7f2e7] text-[#b22222] px-6 py-2.5 rounded-sm text-[12px] font-bold tracking-[0.15em] flex items-center gap-2 transition-all shadow-sm active:scale-95 group border border-[#b22222] hover:bg-[#b22222] hover:text-[#f7f2e7] font-serif"
          >
            开启博物馆
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </header>
      
      {/* 核心展示区 */}
      <main className="flex-1 min-h-[0] grid grid-cols-1 lg:grid-cols-12 gap-5 p-5 pb-5 relative z-10 w-full max-w-[1800px] mx-auto">
        
        {/* 左侧：纪略与技法 */}
        <section className="col-span-1 lg:col-span-3 flex flex-col gap-5 min-h-0">
          <div className="shrink-0">
            <NarrativeAndKnowledgeModule />
          </div>
          
          {/* 传统营造核心技法图笺 */}
          <div className="flex-1 border border-[#2a2a2a]/10 bg-white/40 p-4 flex flex-col min-h-0 shadow-sm relative overflow-hidden group">
             <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-[#b22222]/[0.04] to-transparent rounded-bl-full pointer-events-none" />
             <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-[#2a2a2a]/[0.03] to-transparent rounded-tr-full pointer-events-none" />
             <BlockTitle title="传统营造核心技法图笺" />
             <div className="flex-1 overflow-y-auto mt-1 custom-scrollbar flex flex-col gap-2 relative z-10 pr-2">
               {TECHNIQUES.map((tech, idx) => (
                 <div key={idx} className="flex flex-col p-2 bg-[#f7f2e7]/40 hover:bg-[#f7f2e7] transition-colors border border-[#2a2a2a]/5">
                   <div className="flex items-center justify-between mb-1">
                     <span className="font-serif font-bold text-[#b22222] text-[13px]">{tech.name}</span>
                     <span className="w-1.5 h-1.5 bg-[#d48d3f] rotate-45 opacity-60" />
                   </div>
                   <span className="text-[11px] text-[#2a2a2a]/80 font-serif leading-relaxed line-clamp-2">
                     {tech.desc}
                   </span>
                 </div>
               ))}
             </div>
          </div>
        </section>

        {/* 中间：主图表区 */}
        <section className="col-span-1 lg:col-span-6 flex flex-col gap-5 min-h-0 relative">
          
          {/* 古建类别饼图 */}
          <div className="flex-[5.5] border border-[#2a2a2a]/10 bg-white/40 p-4 relative flex flex-col shadow-sm">
             <BlockTitle title="古建遗存类别大观" />
             <div className="flex-1 min-h-0 relative">
               <StaticPieChart />
               
               {/* 饼图中心统计 */}
               <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-2">
                  <span className="text-[#2a2a2a]/60 font-serif text-[12px] mb-1 tracking-[0.2em]">收录总规制</span>
                  <span className="text-[#b22222] font-serif font-bold text-5xl">433</span>
               </div>
             </div>
          </div>

          {/* 千年木构斗栱法则演进 */}
          <div className="flex-[4.5] border border-[#2a2a2a]/10 bg-white/40 p-4 flex flex-col shadow-sm relative overflow-hidden group">
             {/* 装饰图块 */}
             <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-[#2a2a2a]/[0.03] to-transparent rounded-bl-full pointer-events-none" />
             <div className="absolute bottom-0 left-0 w-16 h-16 bg-gradient-to-tr from-[#4a5d4e]/[0.05] to-transparent rounded-tr-full pointer-events-none" />
             
             <BlockTitle title="木构斗栱规制演进 (柱高占比与出跳幅度)" />
             <div className="flex-1 min-h-0 -ml-4 mt-2 relative z-10">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={DOUGONG_EVOLUTION} margin={{ top: 20, right: 30, left: 10, bottom: 5 }}>
                    <defs>
                      <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#4a5d4e" stopOpacity={0.8} />
                        <stop offset="100%" stopColor="#4a5d4e" stopOpacity={0.1} />
                      </linearGradient>
                      <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#d48d3f" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="#d48d3f" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(42,42,42,0.1)" />
                    <XAxis 
                      dataKey="dynasty" 
                      axisLine={{stroke: 'rgba(42,42,42,0.2)'}} 
                      tickLine={false} 
                      tick={{fill: '#2a2a2a', fontSize: 11, fontFamily: 'Noto Serif SC', fontWeight: 600}} 
                      dy={10}
                    />
                    <YAxis 
                      yAxisId="left"
                      name="比例(%)" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{fill: '#4a5d4e', opacity: 0.8, fontSize: 10, fontWeight: 'bold'}} 
                      dx={-5} 
                    />
                    <YAxis 
                      yAxisId="right"
                      orientation="right"
                      name="幅度(m)" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{fill: '#d48d3f', opacity: 0.8, fontSize: 10, fontWeight: 'bold'}} 
                      dx={5} 
                    />
                    <RechartsTooltip content={<DougongTooltip />} cursor={{fill: 'rgba(42,42,42,0.03)'}} />
                    <Area yAxisId="right" type="monotone" dataKey="spread" fill="url(#areaGrad)" stroke="none" />
                    <Bar yAxisId="left" dataKey="ratio" name="ratio" fill="url(#barGrad)" barSize={28} radius={[4, 4, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="spread" name="spread" stroke="#d48d3f" strokeWidth={3} dot={{r: 5, fill: '#f7f2e7', stroke: '#d48d3f', strokeWidth: 2}} activeDot={{r: 7, fill: '#d48d3f', stroke: '#f7f2e7', strokeWidth: 2}} />
                  </ComposedChart>
                </ResponsiveContainer>
             </div>
          </div>
        </section>

        {/* 右侧：统计与地域 */}
        <section className="col-span-1 lg:col-span-3 flex flex-col gap-5 min-h-0">
          
          {/* 营造词云 */}
          <div className="flex-[4] border border-[#2a2a2a]/10 bg-white/40 p-4 flex flex-col min-h-0 shadow-sm relative overflow-hidden group">
             <div className="absolute top-0 left-0 w-16 h-16 bg-gradient-to-br from-[#d48d3f]/[0.05] to-transparent rounded-br-full pointer-events-none" />
             <BlockTitle title="营造词云" />
             <div className="flex-1 flex flex-col justify-center items-center mt-4 mb-2 relative z-10 w-full px-2">
               {ROOF_WORD_ROWS.map((row, rowIdx) => (
                 <div
                   key={rowIdx}
                   className="flex items-end justify-center w-full min-h-[0]"
                   style={{ zIndex: 10 - rowIdx, marginTop: rowIdx === 0 ? 0 : '-4px' }}
                 >
                   {row.map((word, wIdx) => (
                     <span
                       key={wIdx}
                       className="font-serif leading-none whitespace-nowrap drop-shadow-sm transition-transform hover:scale-110 hover:-translate-y-1 cursor-default mx-1 xl:mx-1.5"
                       style={{
                         fontSize: `${word.size * 0.85}px`,
                         color: word.color,
                         opacity: word.opacity,
                         fontWeight: word.weight,
                         transform: `rotate(${word.rotate || 0}deg) translateY(${word.translateY || 0}px)`,
                         textShadow: '0 1px 2px rgba(0,0,0,0.05)',
                       }}
                     >
                       {word.text}
                     </span>
                   ))}
                 </div>
               ))}
             </div>
          </div>

          {/* 四大营造流派图谱 */}
          <div className="flex-[6] border border-[#2a2a2a]/10 bg-white/40 p-4 flex flex-col min-h-0 shadow-sm relative">
             <BlockTitle title="三大典型营造派别技艺特征谱系" />
             <div className="flex-1 w-full relative">
               <ResponsiveContainer width="100%" height="100%">
                 <RadarChart cx="50%" cy="50%" outerRadius="65%" data={ARTISAN_SCHOOLS}>
                   <defs>
                     <radialGradient id="leiColor" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                       <stop offset="0%" stopColor="#b22222" stopOpacity={0} />
                       <stop offset="100%" stopColor="#b22222" stopOpacity={0.5} />
                     </radialGradient>
                     <radialGradient id="xiangColor" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                       <stop offset="0%" stopColor="#4a5d4e" stopOpacity={0} />
                       <stop offset="100%" stopColor="#4a5d4e" stopOpacity={0.5} />
                     </radialGradient>
                     <radialGradient id="jinColor" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                       <stop offset="0%" stopColor="#d48d3f" stopOpacity={0} />
                       <stop offset="100%" stopColor="#d48d3f" stopOpacity={0.5} />
                     </radialGradient>
                   </defs>
                   <PolarGrid stroke="rgba(42,42,42,0.15)" strokeDasharray="3 3"/>
                   <PolarAngleAxis dataKey="subject" tick={{fill: '#2a2a2a', fontSize: 11, fontFamily: 'Noto Serif SC', fontWeight: 600}} />
                   <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
                   <Radar name="样式雷(皇家京作)" dataKey="样式雷" stroke="#b22222" strokeWidth={2.5} fill="url(#leiColor)" fillOpacity={1} dot={{ r: 3, fill: '#b22222', stroke: 'none' }} activeDot={{ r: 5, stroke: '#f7f2e7', strokeWidth: 2 }} />
                   <Radar name="香山帮(温润苏作)" dataKey="香山帮" stroke="#4a5d4e" strokeWidth={2.5} fill="url(#xiangColor)" fillOpacity={1} dot={{ r: 3, fill: '#4a5d4e', stroke: 'none' }} activeDot={{ r: 5, stroke: '#f7f2e7', strokeWidth: 2 }} />
                   <Radar name="晋系匠(厚重北作)" dataKey="晋系匠" stroke="#d48d3f" strokeWidth={2.5} fill="url(#jinColor)" fillOpacity={1} dot={{ r: 3, fill: '#d48d3f', stroke: 'none' }} activeDot={{ r: 5, stroke: '#f7f2e7', strokeWidth: 2 }} />
                   <Legend 
                     wrapperStyle={{ fontSize: '11px', fontFamily: 'Noto Serif SC', fontWeight: 'bold' }}
                     iconType="circle"
                     iconSize={8}
                   />
                   <RechartsTooltip 
                      cursor={{stroke: 'rgba(42,42,42,0.2)', strokeWidth: 1}}
                      contentStyle={{ backgroundColor: 'rgba(247, 242, 231, 0.95)', border: '1px solid rgba(42,42,42,0.2)', borderRadius: 4, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
                      itemStyle={{ fontSize: '11px', fontWeight: 'bold', fontFamily: 'Noto Serif SC', padding: '2px 0' }}
                      labelStyle={{ fontFamily: 'Noto Serif SC', fontWeight: 'bold', color: '#2a2a2a', marginBottom: '6px', borderBottom: '1px solid rgba(42,42,42,0.1)', paddingBottom: '4px' }}
                   />
                 </RadarChart>
               </ResponsiveContainer>
             </div>
          </div>

        </section>

      </main>
    </div>
  );
}
