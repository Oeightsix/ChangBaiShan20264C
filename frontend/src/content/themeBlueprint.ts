export interface ThemeDataTarget {
  data: string
  source: string
  purpose: string
}

export interface ThemeVisualDirection {
  title: string
  chartType: string
  description: string
}

export interface ThemeBullet {
  title: string
  text: string
}

export interface ThemeChapterBlueprint {
  intro: string
  role: ThemeBullet[]
  dataTargets: ThemeDataTarget[]
  visualDirections: ThemeVisualDirection[]
  bridge: string
}

export const THEME_CHAPTER_BLUEPRINT: Record<string, ThemeChapterBlueprint> = {
  chapter1: {
    intro:
      '第一章负责给整个作品立规矩：不是泛泛地谈“中国古建筑”，而是在比赛主题限定下，围绕民居、官府、皇宫、桥梁四类建筑，建立一个时间边界清晰、样本来源明确、后续可持续扩展的数据叙事底座。',
    role: [
      {
        title: '主题边界',
        text: '先把纳入和排除规则讲清，尤其要明确不含庙宇、宝塔、陵寝、祠堂等内容，避免后续叙事越做越散。',
      },
      {
        title: '时间与样本',
        text: '把 1911 年以前作为统一上限，同时交代样本来源、整理口径与制度批次，为后面每章的图表建立可信前提。',
      },
      {
        title: '方法入口',
        text: '让观众一开始就知道：这是一个以数据和案例共同支撑的建筑文明叙事系统，而不是仅靠视觉包装的展示页。',
      },
    ],
    dataTargets: [
      {
        data: '四类建筑标准化分类表',
        source: '全国重点文物保护单位名录 + 人工复核',
        purpose: '把比赛主题真正落到可计算、可筛选、可追溯的样本框架内。',
      },
      {
        data: '时间边界与样本底座表',
        source: '现有建筑主表 + 朝代标准化结果',
        purpose: '统一后续各章的时间轴、类型轴和空间轴。',
      },
      {
        data: '代表性建筑索引',
        source: '现有案例库 + 后续人工标注',
        purpose: '为后面各章准备反复出现的情感锚点和解释案例。',
      },
    ],
    visualDirections: [
      {
        title: '主题边界矩阵',
        chartType: 'Scope Matrix / Timeline',
        description: '用四类建筑、历史朝代、制度批次三个维度，一次性讲清作品边界。',
      },
      {
        title: '样本基座总览',
        chartType: 'Treemap / Partition',
        description: '先让观众看到总样本如何被分配到四类建筑与朝代结构中。',
      },
      {
        title: '制度命名时间轴',
        chartType: 'Timeline Ribbon / Lollipop',
        description: '用现代制度公布批次，把古代建筑如何进入今天公共视野可视化。',
      },
    ],
    bridge:
      '这一章不追求强结论，而是把母题和方法定稳。边界一旦稳定，后面的每一章都能更大胆地细化图表，而不用担心偏离主题。',
  },
  chapter2: {
    intro:
      '第二章承担“总览”的角色。它不是简单分类展示，而是用社会功能、空间分布和建筑形态三条线，把民居、官府、皇宫、桥梁共同放进一个总体文明框架中。',
    role: [
      {
        title: '功能总览',
        text: '回答四类建筑分别服务于谁、承担什么社会职能，以及它们在国家与地方生活中所处的不同层级。',
      },
      {
        title: '空间总览',
        text: '从省域、城市、水系、节点交通等角度，搭出后续细分章节共用的地理背景板。',
      },
      {
        title: '类型比较',
        text: '让观众在进入单类章节前，先建立一个关于规模、密度、制度性与工程性的总体比较坐标。',
      },
    ],
    dataTargets: [
      {
        data: '类型-朝代-省份交叉表',
        source: '现有样本主表',
        purpose: '支撑总览型热力图、分面柱图和空间分布图。',
      },
      {
        data: '功能标签与结构标签',
        source: '人工补标 + 建筑史资料',
        purpose: '让四类建筑不只停留在名称层面，而能进一步细分内部差异。',
      },
      {
        data: '空间节点表',
        source: '坐标数据 + 水系/古都/交通线辅助数据',
        purpose: '为后续地理叙事和网络图预留接口。',
      },
    ],
    visualDirections: [
      {
        title: '四类建筑比较图谱',
        chartType: 'Small Multiples / Faceted Bars',
        description: '在同一章节里建立四类建筑的整体坐标系，方便后续单章深入。',
      },
      {
        title: '类型空间分布总图',
        chartType: 'Categorical Map / Density Overlay',
        description: '把四类建筑的空间格局一图看清，形成全局印象。',
      },
      {
        title: '功能-结构比较矩阵',
        chartType: 'Heatmap / Dumbbell Matrix',
        description: '把服务对象、结构复杂度、制度强度放进一个比较框架里。',
      },
    ],
    bridge:
      '第二章把“总体认识”搭起来，后面再拆到民居、官府、皇宫和桥梁单章时，就能既看到个性，也不会失去全局坐标。',
  },
  chapter3: {
    intro:
      '第三章从民居切入，是因为它最贴近日常生活，也最能展示地域性和长期积累。民居章节后续特别适合做聚落、院落、气候适应和生活方式的密集可视化。',
    role: [
      {
        title: '日常生活',
        text: '把民居看作普通人生活秩序的容器，而不是“低一级”的建筑类型。',
      },
      {
        title: '地域智慧',
        text: '强调材料、气候、地形和家庭结构如何共同塑造不同区域的民居体系。',
      },
      {
        title: '聚落尺度',
        text: '从单体院落推到街巷、古镇、村落，让民居章节具备更强的空间层次。',
      },
    ],
    dataTargets: [
      {
        data: '民居二级类型表',
        source: '现有样本 + 人工扩展',
        purpose: '把民居细分为院落、古镇、街区、堡寨、会馆式居住群等子类。',
      },
      {
        data: '气候与材料映射',
        source: '现有 enriched 数据',
        purpose: '支撑地域适应与材料选择的高密度比较图。',
      },
      {
        data: '生活故事与地方习俗案例',
        source: '地方志、文旅资料、保护单位简介',
        purpose: '避免民居章节只有统计而缺少生活感和文化厚度。',
      },
    ],
    visualDirections: [
      {
        title: '民居地域谱系图',
        chartType: 'Clustered Map / Faceted Cards',
        description: '把南北、山地、平原、水乡等民居类型组织成一张地域图谱。',
      },
      {
        title: '气候-材料-形制散点场',
        chartType: 'Scatter / Bubble',
        description: '让地域环境如何塑造民居形制在同一张图里可见。',
      },
      {
        title: '聚落层级树图',
        chartType: 'Sunburst / Treemap',
        description: '从单体院落到街巷、聚落，展示民居在空间上的层级展开。',
      },
    ],
    bridge:
      '民居把建筑文明落到普通人的生活世界里。接下来进入官府章节，叙事会从生活空间切换到治理空间，形成明显对照。',
  },
  chapter4: {
    intro:
      '第四章讲官府，重点不是“古代政府办公楼长什么样”，而是说明权力、程序、等级与城市治理如何被建筑组织起来。这章天然适合做制度性、流程性和空间秩序型图表。',
    role: [
      {
        title: '治理空间',
        text: '把官府建筑看作地方治理的空间界面，展示制度如何进入日常城市生活。',
      },
      {
        title: '等级秩序',
        text: '突出轴线、门制、分区和礼制关系，让观众理解建筑如何参与秩序生产。',
      },
      {
        title: '节点网络',
        text: '通过省域、府州县层级或重要政治节点，把官府放回治理网络中理解。',
      },
    ],
    dataTargets: [
      {
        data: '官府子类表',
        source: '样本补标 + 建筑史资料',
        purpose: '区分衙署、行宫、书院式官署、园林附属空间等不同职能类型。',
      },
      {
        data: '职能分区与礼制标签',
        source: '人工标注',
        purpose: '为后续做空间流程图和秩序矩阵提供结构化字段。',
      },
      {
        data: '政治层级与城市节点表',
        source: '历史地理资料 + 样本坐标',
        purpose: '让官府章节具备更清晰的制度尺度与空间尺度。',
      },
    ],
    visualDirections: [
      {
        title: '治理层级图',
        chartType: 'Icicle / Hierarchy Diagram',
        description: '把官府建筑放进地方治理层级，展示不同层级空间的差异。',
      },
      {
        title: '官府功能流线图',
        chartType: 'Flowchart / Sankey',
        description: '用访问流程、职能分区和空间节点解释官府建筑不是装饰，而是制度工具。',
      },
      {
        title: '礼制等级矩阵',
        chartType: 'Heatmap / Dot Matrix',
        description: '比较不同官府类型在轴线、门制、庭院和礼序上的规格差异。',
      },
    ],
    bridge:
      '官府章节把地方治理讲清楚，下一章顺势上升到皇宫，让空间权力从地方尺度进入国家尺度。',
  },
  chapter5: {
    intro:
      '第五章的皇宫是整部作品中最具视觉张力的核心章节之一。它适合承载大图、总图、细节图与制度逻辑的叠合，也是展示“建筑成就被推向极致”最直观的一章。',
    role: [
      {
        title: '权力中心',
        text: '把皇宫视为国家权力、礼制秩序与审美规范共同作用下的总体工程。',
      },
      {
        title: '总体布局',
        text: '强调中轴、前朝后寝、宫城层级与皇家园林构成的复合空间系统。',
      },
      {
        title: '工艺极致',
        text: '从营造规格、装饰语言、空间序列和象征意义上展示皇宫章节的高度。',
      },
    ],
    dataTargets: [
      {
        data: '皇宫与皇家园林样本清单',
        source: '现有样本 + 补充案例',
        purpose: '为皇宫章节建立更稳定的案例池和空间类型库。',
      },
      {
        data: '礼制空间标签',
        source: '人工标注 + 建筑史资料',
        purpose: '支撑中轴、礼序、功能分区和建筑等级的可视化。',
      },
      {
        data: '代表案例图文索引',
        source: '博物馆/文保公开资料',
        purpose: '让这一章具备更强的图像叙事和沉浸感。',
      },
    ],
    visualDirections: [
      {
        title: '宫城空间序列图',
        chartType: 'Axial Diagram / Story Layout',
        description: '用空间推进而不是纯文字，讲清皇宫的礼序与权力结构。',
      },
      {
        title: '皇家建筑规格矩阵',
        chartType: 'Matrix / Annotated Table',
        description: '把功能、等级、装饰、尺度放进专业表格化表达中。',
      },
      {
        title: '皇宫案例比较板',
        chartType: 'Small Multiples / Image-linked Cards',
        description: '用多案例并置展现皇宫体系的统一性与差异性。',
      },
    ],
    bridge:
      '皇宫章把建筑成就推到国家级工程与礼制审美的最高点。下一章转向桥梁，会把叙事重心从权力与礼制切换到交通与工程。',
  },
  chapter6: {
    intro:
      '第六章聚焦桥梁。桥梁天然适合做工程参数、结构比较、网络连接和时间演变类图表，也最容易把“古代建筑成就”与“自然科学成就”直接连起来。',
    role: [
      {
        title: '工程视角',
        text: '把桥梁视为跨越河流障碍的技术解决方案，而非单纯的审美对象。',
      },
      {
        title: '交通网络',
        text: '强调桥梁在城市联系、商贸流通与区域整合中的枢纽作用。',
      },
      {
        title: '结构创新',
        text: '用不同结构形式的对比，展示古代桥梁在技术层面的演化路径。',
      },
    ],
    dataTargets: [
      {
        data: '桥梁结构参数表',
        source: '现有样本 + 文献补充',
        purpose: '补足跨度、孔数、结构形式、材料等工程向指标。',
      },
      {
        data: '水系与交通节点数据',
        source: 'CHGIS / 河流数据 / 历史交通资料',
        purpose: '支持桥梁章节的网络化和空间化叙事。',
      },
      {
        data: '典型桥梁案例',
        source: '文保资料 + 学术资料',
        purpose: '为结构创新提供具有辨识度的案例锚点。',
      },
    ],
    visualDirections: [
      {
        title: '桥梁结构谱系图',
        chartType: 'Parallel Sets / Sankey',
        description: '连接结构形式、材料、跨径与时代，形成桥梁技术谱系。',
      },
      {
        title: '水系桥梁网络图',
        chartType: 'Flow Map / Network Map',
        description: '把桥梁放回河流和交通网络中，凸显其公共基础设施属性。',
      },
      {
        title: '工程参数散点场',
        chartType: 'Bubble / Scatter',
        description: '在一张图里比较跨径、年代、材料和结构复杂度。',
      },
    ],
    bridge:
      '桥梁章节让“建筑成就”具备了最强的工程说服力。接下来第七章会把四类建筑背后的共同技术系统抽象出来，形成真正的营造科学主题。',
  },
  chapter7: {
    intro:
      '第七章是整部作品的技术理论中轴。前面四章已经提供了类型个案，这一章把共同的结构逻辑、材料选择、尺度控制和气候适应机制抽象出来，专门回答“成就为什么成立”。',
    role: [
      {
        title: '结构逻辑',
        text: '比较木构、砖木、石构等体系在承重、跨度、耐久性与施工组织上的差异。',
      },
      {
        title: '环境适配',
        text: '解释建筑体系如何根据地形、气候、降水和资源条件做出技术响应。',
      },
      {
        title: '系统视角',
        text: '把建筑成就理解为一套可迁移、可复用、可传承的技术系统，而非孤立名作。',
      },
    ],
    dataTargets: [
      {
        data: '材料-气候-年代联合数据',
        source: '现有 enriched 数据',
        purpose: '支撑环境适配与技术逻辑的多维映射。',
      },
      {
        data: '桥梁与大型建筑工程参数',
        source: '文献补充',
        purpose: '增强“科学成就”部分的硬指标厚度。',
      },
      {
        data: '构造术语与技术标签',
        source: '《营造法式》、教材、词典',
        purpose: '让技术表达更专业，也方便后续做知识网络图。',
      },
    ],
    visualDirections: [
      {
        title: '材料-气候岭线图',
        chartType: 'Ridgeline Plot',
        description: '适合展示同类材料在不同环境中的留存与适配差异。',
      },
      {
        title: '技术逻辑平行坐标图',
        chartType: 'Parallel Coordinates',
        description: '把材料、结构、气候、年代与功能压缩进一张高密度图。',
      },
      {
        title: '构造知识网络',
        chartType: 'Network Graph',
        description: '连接构造术语、类型、材料和代表建筑，形成技术知识图谱。',
      },
    ],
    bridge:
      '当“营造科学”被讲成一套系统之后，人物和匠作章节就不再只是传记展示，而是知识生产者的登场。',
  },
  chapter8: {
    intro:
      '第八章把焦点从建筑物转向建筑知识的生产者。人物与匠作章节后续可以承接人物时间轴、关系网络、贡献矩阵和案例映射，既能提高信息密度，也能增强答辩时的学术说服力。',
    role: [
      {
        title: '关键人物',
        text: '围绕李春、李诫、蒯祥、样式雷等人物或家族，展示不同历史阶段的知识代表。',
      },
      {
        title: '匠作群体',
        text: '不只讲名人，也讲营造机构、工匠谱系和家族传承，避免叙事过于单薄。',
      },
      {
        title: '人物-作品关系',
        text: '把人物、代表建筑、著作和技术贡献连接起来，形成系统而不是传记碎片。',
      },
    ],
    dataTargets: [
      {
        data: '建筑科学家与匠作人物表',
        source: '教材、辞典、论文、专著',
        purpose: '建立可视化的人物时序与人物标签体系。',
      },
      {
        data: '人物-作品-贡献映射表',
        source: '人工整理',
        purpose: '支撑网络图、矩阵图和专题卡片。',
      },
      {
        data: '地域与朝代关联',
        source: '人物资料 + 建筑案例表',
        purpose: '展示人物和工匠传统如何嵌入历史空间。',
      },
    ],
    visualDirections: [
      {
        title: '人物时间长卷',
        chartType: 'Timeline / Storyline',
        description: '把杰出人物放进朝代长时段中，形成连续认知。',
      },
      {
        title: '人物-建筑关系网络',
        chartType: 'Network Graph',
        description: '一张图连接人物、著作、建筑与技术贡献，适合答辩展示。',
      },
      {
        title: '贡献矩阵',
        chartType: 'Heatmap / Node Matrix',
        description: '比较不同人物在桥梁、著作、制度营造、园林设计等方面的重心差异。',
      },
    ],
    bridge:
      '人物与匠作说明了“谁创造了成就”，下一章就自然转向“这些知识如何被记录、固化和传播”。',
  },
  chapter9: {
    intro:
      '第九章承担知识传播和文化升华的任务。它既要讲《营造法式》《园冶》等著作，也要讲制度文本、地方营造传统和公众文化记忆如何共同维持建筑知识的延续。',
    role: [
      {
        title: '著作系统',
        text: '把古代建筑知识从个体经验推进到文本系统，让作品更符合“古建筑著作”主题方向。',
      },
      {
        title: '制度传播',
        text: '说明知识如何通过制度、作法、工匠实践与地方传播被复制和延续。',
      },
      {
        title: '文化表达',
        text: '把建筑看作礼制、美学、空间观念和文明记忆的载体，形成更高层次的解释。',
      },
    ],
    dataTargets: [
      {
        data: '著作目录基础表',
        source: '古建筑学专著目录整理',
        purpose: '支撑著作时间线、谱系图和主题映射图。',
      },
      {
        data: '著作-建筑类型-技术主题映射',
        source: '人工标注',
        purpose: '让文本内容真正和四类建筑、营造科学发生连接。',
      },
      {
        data: '文化传播案例',
        source: '地方建筑传统、非遗、公开资料',
        purpose: '把抽象的“传播”转化成可展示的传播路径。',
      },
    ],
    visualDirections: [
      {
        title: '著作谱系树',
        chartType: 'Sunburst / Icicle',
        description: '展示古代建筑著作如何形成知识谱系。',
      },
      {
        title: '文本-类型-技术桑基图',
        chartType: 'Sankey Diagram',
        description: '把著作主题、建筑类型和技术关键词串成知识流向图。',
      },
      {
        title: '文化传播地图',
        chartType: 'Linked Map / Flow Map',
        description: '展示著作与地方传统、典型建筑、公众认知之间的传播关系。',
      },
    ],
    bridge:
      '当知识的生产和传播都建立起来后，最后一章就不再只是做风险排行，而是把保护决策放回完整文明系统中理解。',
  },
  chapter10: {
    intro:
      '第十章保留你原项目最强的分析能力，但角色已经发生变化。它不再是开篇母题，而是整部作品的终章升华：在理解中国古代建筑成就之后，我们今天应该如何决定优先守护谁。',
    role: [
      {
        title: '当代可见性',
        text: '说明今天被看见、被统计、被保护的样本，本身已经经历了时间与制度的层层筛选。',
      },
      {
        title: '风险与价值',
        text: '把风险、不可替代性和制度响应整合成更有说服力的保护判断框架。',
      },
      {
        title: '决策导向',
        text: '终章的目标不是煽情，而是输出一个可以答辩、可以解释、可以延展的优先保护逻辑。',
      },
    ],
    dataTargets: [
      {
        data: '风险指数与不可替代性数据',
        source: '现有 chapter5 输出 + 后续补充',
        purpose: '延续你已有的数据优势，作为终章核心证据。',
      },
      {
        data: '高风险案例样本',
        source: '公开保护信息 + 样本库',
        purpose: '让终章具备具体对象，而不是只停留在抽象矩阵。',
      },
      {
        data: '保护等级与制度响应',
        source: '国保批次与公开资料',
        purpose: '把风险判断推进到治理与决策层面。',
      },
    ],
    visualDirections: [
      {
        title: '风险 × 不可替代性矩阵',
        chartType: 'Quadrant Scatter / Priority Matrix',
        description: '把“谁更危险”和“谁更关键”放在同一张图里。',
      },
      {
        title: '记忆收缩压力曲线',
        chartType: 'Multi-line Stress Curve',
        description: '模拟高风险样本流失后，朝代、区域和类型记忆如何塌缩。',
      },
      {
        title: '优先保护决策表',
        chartType: 'Professional Data Table',
        description: '把终章结论落成专业、克制、可信的保护建议清单。',
      },
    ],
    bridge:
      '终章把整部作品的意义从“看见古代建筑成就”推进到“为今天如何守护这些成就提供依据”，让原有存亡分析真正成为升华，而不是偏题。',
  },
}
