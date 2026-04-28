import React, { useState } from 'react';
import {
   ArrowRight,
   BookOpen,
   Building,
   Database,
   FileSearch,
   Landmark,
   Layers,
} from 'lucide-react';

interface PanoramaDashboardProps {
   onEnter: () => void;
}

const screenStats = [
   {
      label: '建筑样本 / Samples',
      value: '433',
      description: '民居、官府、皇宫、桥梁四类 1911 年前古建筑样本',
      icon: <Building className="w-5 h-5 text-[#B03A2E]" />,
   },
   {
      label: '历史断面 / Eras',
      value: '10',
      description: '从早期营造遗存到清末建筑的时间切片',
      icon: <Layers className="w-5 h-5 text-[#8B7355]" />,
   },
   {
      label: '知识语料 / Corpus',
      value: '246+',
      description: '人物、典籍、关系、术语与工程知识共同构成语义索引',
      icon: <BookOpen className="w-5 h-5 text-[#2E5266]" />,
   },
   {
      label: '档案图像 / Archives',
      value: '15',
      description: '章节档案图像、坐标和来源状态',
      icon: <FileSearch className="w-5 h-5 text-[#6B8E6B]" />,
   },
];

const registryItems = [
   {
      title: '空间底座',
      meta: '/data/buildings_points.geojson',
      body: '433 个点位负责回答“建筑在哪里”。',
   },
   {
      title: '构造词典',
      meta: '/data/add/architecture_terms.json',
      body: '术语、斗拱、屋顶等级支撑构造型装置。',
   },
   {
      title: '宫殿尺度',
      meta: '/data/chapter4 + /data/add',
      body: '中轴、时间事件与同尺度比较。',
   },
   {
      title: '桥梁工程',
      meta: '/data/chapter5/bridge_*.json',
      body: '桥型、跨径与施工步骤。',
   },
];

const PanoramaDashboard: React.FC<PanoramaDashboardProps> = ({ onEnter }) => {
   const [activeItem, setActiveItem] = useState(0);
   const active = registryItems[activeItem];

   return (
      <div className="w-full h-full bg-[#FDFBF0] overflow-hidden font-serif relative text-[#1A1612]">
         <div
            className="absolute inset-0 opacity-60 pointer-events-none"
            style={{
               backgroundImage:
                  'linear-gradient(to right, rgba(139,115,85,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(139,115,85,0.08) 1px, transparent 1px)',
               backgroundSize: '40px 40px',
            }}
         />
         <div
            className="absolute inset-0 pointer-events-none"
            style={{
               background:
                  'radial-gradient(circle at 20% 18%, rgba(193,75,58,0.12), transparent 28%), radial-gradient(circle at 76% 22%, rgba(46,82,102,0.12), transparent 24%), linear-gradient(180deg, rgba(255,255,255,0.84), rgba(247,241,225,0.68))',
            }}
         />

         <div className="relative z-10 w-full h-full flex flex-col p-12 max-w-[1720px] mx-auto">
            <div className="flex justify-between items-center mb-12 border-b border-[#8B7355]/20 pb-8">
               <div className="flex items-center gap-12">
                  <div className="flex items-center gap-3">
                     <div className="w-2 h-2 bg-[#B03A2E]" />
                     <span className="text-[10px] tracking-[0.4em] font-sans text-[#1A1612]/50 uppercase">
                        Data Atlas / 数据总览
                     </span>
                  </div>
                  <div className="h-4 w-px bg-[#8B7355]/20" />
                  <div className="text-[10px] tracking-[0.35em] font-sans text-[#1A1612]/42 uppercase">
                     Pre-1911 Chinese Architecture
                  </div>
               </div>
               <div className="flex items-center gap-6 text-[10px] tracking-[0.34em] font-sans text-[#1A1612]/36 uppercase">
                  <span>Local Static Data</span>
                  <span>April 2026</span>
               </div>
            </div>

            <header className="mb-14 grid grid-cols-[minmax(0,1fr)_auto] gap-10 items-end">
               <div className="space-y-5">
                  <p className="text-[#B03A2E] text-xs tracking-[0.5em] uppercase font-sans font-bold">
                     Data Curation Hub
                  </p>
                  <h1 className="text-8xl font-bold tracking-tighter leading-none">
                     筑迹千年
                     <span className="block text-3xl mt-4 tracking-[0.28em] font-sans font-semibold text-[#1A1612]/46">
                        中国古建筑数字瞻览台
                     </span>
                  </h1>
                  <p className="text-xl text-[#1A1612]/58 font-light max-w-4xl leading-relaxed">
                     入口页仅保留数据图形拼接与入馆按钮。
                  </p>
               </div>
               <div className="text-right border-l border-[#8B7355]/18 pl-8">
                  <div className="text-xs tracking-[0.34em] text-[#B03A2E] font-sans font-bold uppercase mb-4">
                     Museum Access
                  </div>
                  <button
                     onClick={onEnter}
                     className="group flex items-center gap-4 bg-[#1A1612] text-[#FDFBF0] px-12 py-5 font-bold hover:bg-[#B03A2E] transition-all duration-500"
                  >
                     开卷入境
                     <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
                  </button>
               </div>
            </header>

            <div className="grid grid-cols-4 gap-5 mb-10">
               {screenStats.map((stat) => (
                  <article key={stat.label} className="bg-white/62 border border-[#8B7355]/14 p-7 relative overflow-hidden">
                     <div className="absolute top-0 right-0 w-16 h-16 border-l border-b border-[#8B7355]/12 bg-[#F7F1E1]/70" />
                     <div className="mb-6">{stat.icon}</div>
                     <div className="text-5xl font-bold mb-2 tracking-tighter">{stat.value}</div>
                     <div className="text-[10px] uppercase tracking-widest text-[#1A1612]/42 font-sans font-bold mb-4">
                        {stat.label}
                     </div>
                     <p className="text-xs text-[#1A1612]/58 leading-relaxed font-sans">{stat.description}</p>
                  </article>
               ))}
            </div>

            <div className="grid grid-cols-12 gap-8 flex-1 min-h-0">
               <section className="col-span-8 bg-white/58 border border-[#8B7355]/14 p-10 relative flex flex-col">
                  <div className="flex justify-between items-center mb-8">
                     <h3 className="text-xl font-bold flex items-center gap-4 uppercase tracking-widest text-[#1A1612]/72">
                        <Database className="w-5 h-5 text-[#8B7355]" />
                        数据图形轨道 / Data Registry
                     </h3>
                     <span className="text-[10px] font-sans tracking-[0.28em] text-[#1A1612]/38 uppercase">
                        Click items to inspect
                     </span>
                  </div>

                  <div className="grid grid-cols-2 gap-5 flex-1">
                     {registryItems.map((item, index) => (
                        <button
                           key={item.title}
                           type="button"
                           onClick={() => setActiveItem(index)}
                           className={`text-left border p-7 transition-all duration-500 ${
                              activeItem === index
                                 ? 'border-[#B03A2E] bg-[#FFFDF6]'
                                 : 'border-[#8B7355]/14 bg-[#F7F1E1]/42 hover:bg-white/80'
                           }`}
                        >
                           <span className="text-[10px] font-sans tracking-[0.28em] text-[#B03A2E]/70 uppercase">
                              {String(index + 1).padStart(2, '0')}
                           </span>
                           <strong className="block mt-5 text-2xl">{item.title}</strong>
                           <em className="block mt-3 text-[11px] not-italic font-sans text-[#2E5266]/70">
                              {item.meta}
                           </em>
                           <p className="mt-5 text-sm leading-relaxed font-sans text-[#1A1612]/58">{item.body}</p>
                        </button>
                     ))}
                  </div>
               </section>

               <aside className="col-span-4 flex flex-col gap-8">
                  <div className="bg-white/70 border border-[#8B7355]/14 p-10 flex-1">
                     <Landmark className="w-8 h-8 text-[#B03A2E] mb-8" />
                     <span className="text-[10px] font-bold text-[#8B7355] uppercase tracking-[0.3em] font-sans block mb-4">
                        Active Data
                     </span>
                     <h4 className="text-4xl font-bold leading-tight mb-6">{active.title}</h4>
                     <p className="text-sm text-[#1A1612]/60 leading-relaxed font-sans">{active.body}</p>
                     <div className="mt-10 pt-8 border-t border-[#8B7355]/16 text-xs text-[#2E5266]/70 font-sans break-all">
                        {active.meta}
                     </div>
                  </div>
                  <div className="bg-[#B03A2E]/8 border border-[#B03A2E]/18 p-8">
                     <span className="text-[10px] font-bold text-[#B03A2E] uppercase tracking-widest font-sans block mb-3">
                        Curation Rule
                     </span>
                     <p className="text-xs text-[#1A1612]/62 leading-relaxed">
                        轻量数据大屏 · 点击进入 3D 展厅。
                     </p>
                  </div>
               </aside>
            </div>
         </div>
      </div>
   );
};

export default PanoramaDashboard;

