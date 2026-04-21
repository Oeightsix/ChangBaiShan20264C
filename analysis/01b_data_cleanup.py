"""
analysis/01b_data_cleanup.py
对 data/processed/buildings.csv 做人工审核级深度清洗：
  1. 修复 climate_zone 字段乱码
  2. 剔除违规条目（文庙/城隍庙/关帝庙/祠堂等宗教祭祀建筑）
  3. 修复 bld_type 误标记录
  4. 覆盖写回 buildings.csv + buildings.geojson
运行：  python analysis/01b_data_cleanup.py
"""
from __future__ import annotations

import logging
from pathlib import Path

import pandas as pd
import numpy as np
import geopandas as gpd

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger(__name__)

ROOT     = Path(__file__).parent.parent
CSV_PATH = ROOT / "data/processed/buildings.csv"
GEO_PATH = ROOT / "data/processed/buildings.geojson"


# ══════════════════════════════════════════════════════════════
# 1. climate_zone 乱码修复映射
#    (id → name，基于02_data_enrichment.py K-Means 输出顺序)
# ══════════════════════════════════════════════════════════════
# 根据 zone_stats 温度升序排列的聚类中心：
#   id=0: T≈0.8℃  P≈473mm  → 寒冷干燥区
#   id=2: T≈1.3℃  P≈587mm  → 温带半干旱区
#   id=4: T≈1.6℃  P≈1051mm → 亚热带湿润区
#   id=3: T≈1.7℃  P≈1516mm → 亚热带湿润区（两区相近，取高降水名）
#   id=1: T≈2.1℃  P≈1456mm → 暖温带半湿润区
# （注：WorldClim bio1 单位已 ÷10，但 0.8℃ 明显偏低，说明 scale 尚差，
#   此处仅做标签映射，不改变数值。）
CLIMATE_ZONE_MAP = {
    0: "寒冷干燥区",
    2: "温带半干旱区",
    4: "亚热带湿润区",
    3: "暖温带半湿润区",
    1: "暖温带半湿润区",
}


# ══════════════════════════════════════════════════════════════
# 2. 违规剔除名单（精确名称匹配）
# ══════════════════════════════════════════════════════════════
EXCLUDE_NAMES: set[str] = {
    # ── 文庙 / 孔庙体系 ──────────────────────────────────────
    "平遥文庙", "泉州府文庙", "漳州府文庙大成殿", "岳阳文庙", "富顺文庙",
    "德阳文庙", "建水文庙", "耀县文庙", "贵德文庙及玉皇阁", "正定文庙",
    "武威文庙", "宁远文庙", "平乡文庙大成殿", "定州文庙", "襄陵文庙大成殿",
    "南召文庙", "夏县文庙大成殿", "永和文庙大成殿", "绛州文庙", "绛县文庙",
    "浑源文庙", "静升文庙", "晋源文庙", "太原文庙", "嘉定孔庙", "寿县孔庙",
    "仙游文庙", "建瓯文庙", "赣州文庙", "巨野文庙大成殿", "襄城文庙",
    "郑州城隍庙（含文庙大成殿）", "澧州文庙", "浏阳文庙", "湘阴文庙",
    "乾州文庙", "西充文庙", "渠县文庙", "名山文庙", "石阡府文庙",
    "楚雄文庙", "景东文庙", "石屏文庙建筑群", "合阳文庙", "清源文庙",
    "金庄文庙", "襄垣文庙", "左权文庙大成殿", "代县文庙", "万泉文庙",
    "吉林文庙", "郏县文庙", "河南府文庙", "汝州文庙", "太康文庙",
    "犍为文庙", "安宁文庙", "州城文庙和武庙", "咸阳文庙", "秦安文庙",
    "长子文庙大成殿", "崞阳文庙", "阳城文庙", "静乐文庙", "绩溪文庙",
    "永春文庙", "许昌文庙", "石门文庙", "芷江文庙", "江川文庙",
    "墨江文庙", "正宁文庙大成殿", "静宁文庙", "京孔庙", "尼山孔庙和书院",
    # 曲阜——孔府保留，孔庙剔除（CSV 中条目名为"曲阜孔庙及孔府"整体剔除，
    # 若有独立"孔府"条目则单独保留。根据实际数据决策。）
    "曲阜孔庙及孔府",

    # ── 城隍庙 ───────────────────────────────────────────────
    "潞安府城隍庙", "三原城隍庙", "西安城隍庙", "韩城城隍庙",
    "澄城城隍庙神楼", "榆次城隍庙", "平遥城隍庙", "介休城隍庙",
    "黎城城隍庙", "府城关帝庙", "卢氏城隍庙", "登封城隍庙",
    "彰德府城隍庙", "灌口城隍庙", "兰州府城隍庙", "湟源城隍庙",
    "承德城隍庙", "武功城隍庙", "扶风城隍庙", "泰州城隍庙",
    "揭阳城隍庙", "原武城隍庙", "平和城隍庙",

    # ── 关帝庙 / 武庙 ────────────────────────────────────────
    "广饶关帝庙大殿", "东山关帝庙", "周口关帝庙", "蔚县关帝庙",
    "凤山关帝庙", "大同关帝庙大殿", "洪洞关帝庙", "李庄武庙",
    "泉掌关帝庙", "樊店关帝庙", "许昌关帝庙", "安顺武庙",
    "纳达齐牛录关帝庙", "龙香关帝庙", "寨里关帝庙献殿", "常平关帝庙",
    "汾阳关帝庙", "潦河头关帝庙", "热留关帝庙", "墙下关帝庙",
    "柳枝关帝庙", "轵城关帝庙", "古榕武庙", "解州关帝庙",

    # ── 其他祀典庙宇 / 宗教建筑 ─────────────────────────────
    "太庙", "真武庙", "玄武庙青石殿", "娲皇宫及石刻",
    "席力图召及家庙", "龙王庙行宫",

    # ── 祠堂 / 家庙 / 宗祠 ──────────────────────────────────
    "孔氏南宗家庙", "薛瑄家庙及墓地", "洪坑牌坊群及洪氏家庙",
    "龙川胡氏宗祠", "陈家祠堂", "李纯祠堂", "楠溪江宗祠建筑群",
    "南坞杨氏宗祠", "玉岩包氏宗祠", "华堂王氏宗祠", "吴氏宗祠",
    "洪氏宗祠", "济阳曹氏宗祠", "上章李氏宗祠", "北岸吴氏宗祠",
    "昌溪周氏宗祠", "兴村程氏宗祠", "官田李氏大宗祠", "景贤贾氏宗祠",
    "龙溪祝氏宗祠", "龚氏宗祠两牌楼及浣纱记石雕", "凤山查氏宗祠",
    "新源俞氏宗祠", "茶东陈氏宗祠群", "正定梁氏宗祠", "洑溪徐氏宗祠",
    "石楠塘徐氏宗祠", "下柏石陈大宗祠", "塘下方大宗祠", "三阳洪氏宗祠",
    "石潭吴氏宗祠", "屏山舒氏祠堂", "歙县许氏宗祠", "歙县鲍氏宗祠",
    "大阜潘氏宗祠", "泾县张氏宗祠", "芷溪宗祠建筑", "福安黄氏祠堂",
    "官溪胡氏宗祠", "麻城雷氏祠", "神下李氏宗祠", "虎溪黄氏宗祠",
    "惠山镇祠堂", "郑氏宗祠", "漳州林氏宗祠", "陈埭丁氏宗祠",
    "婺源宗祠", "陡山吴氏祠", "西姜祠堂", "戚继光祠堂及戚继光墓",
    "彭氏宗祠", "绣衣坊", "大渔村王氏宗祠", "汝城古祠堂群",
    "洞口宗祠建筑群", "榉溪孔氏家庙", "喀喇沁亲王府及家庙",

    # ═══ 第二轮人工审核新增剔除（2026-04-20）═══
    # 残存文庙/孔庙体系
    "正定文庙大成殿", "正定府文庙", "安顺文庙", "韩城文庙",
    "漳浦文庙大成殿", "安溪文庙", "福州文庙", "资中文庙和武庙",
    "李庄文庙", "桐城文庙", "旌德文庙", "安福孔庙",
    # 残存武庙/城隍/神庙
    "芮城城隍庙", "梅城文武庙古建筑群", "太原大关帝庙",
    "朱仙镇岳飞庙（含关帝庙）",
    # 残存宗祠/家庙（含复合型一并剔除）
    "石矍村冯氏祠堂", "北二蓝氏宗祠", "甘氏宗祠",
    "绣衣坊（含范氏家庙和中丞公祠）",
    "李光地宅和祠",
    # 类别外溢：牌坊（不属四大类任何一类）
    "双堡牌坊",
}

# ══════════════════════════════════════════════════════════════
# 3. 永久封锁（按 num 精确拦截，防止未来误召回）
#    来自第三轮审查中"扫描误杀候选"的不合规条目
# ══════════════════════════════════════════════════════════════
PERMA_BLOCK_NUMS: set[float] = {
    # 构筑物残件（非独立建筑）
    362.0,   # 襄阳王府绿影壁（仅影壁）
    1120.0,  # 庐山御碑亭（碑亭）
    1148.0,  # 衡王府石坊（仅石坊）
    1235.0,  # 云龙坊与王氏虚堂（牌坊+虚堂）
    # 寺庙 / 教堂 / 佛堂
    232.0,   # 观音堂
    415.0,   # 公输堂（神像供奉处）
    165.0,   # 南堂（天主教堂）
    815.0,   # 川底佛堂
    906.0,   # 大同观音堂
    450.0,   # 水神堂
    1180.0,  # 韩王庙与昼锦堂
    1297.0,  # 双桂堂（禅宗寺院）
    # 宗祠
    573.0,   # 溪头三槐堂（宗祠）
    595.0,   # 德远堂（张氏宗祠）
    408.0,   # 沙湾留耕堂（番禺宗祠）
    # 商业 / 工业
    79.0,    # 胡庆余堂（中药店铺）
    # 近现代 / dynasty未知
    985.0,   # 如皋公立简易师范学堂旧址（近代学堂）
    # 戏台
    1132.0,  # 浒崦名分堂戏台
    # 存疑（偏宗教祭祀，暂封锁）
    436.0,   # 正安尹道真务本堂
}

# ══════════════════════════════════════════════════════════════
# 召回豁免（已手动补入 buildings.csv，pipeline 不得再次剔除）
# ══════════════════════════════════════════════════════════════
RECALL_EXEMPT_NUMS: set[float] = {
    256.0,   # 解州同善义仓 → 官府
    339.0,   # 常平仓       → 官府
    472.0,   # 张掖东仓     → 官府
    765.0,   # 深州盈亿义仓 → 官府
    793.0,   # 丰图义仓     → 官府
    1222.0,  # 大丰仓       → 官府
}


# ══════════════════════════════════════════════════════════════
# 4. bld_type 误标修复
# ══════════════════════════════════════════════════════════════
FIX_TYPE: dict[str, str] = {
    "许家桥将军府":  "官府",   # 原标桥梁，实为明代将军府第
    "杉木桥胡家大院": "民居", # 原标桥梁，实为传统民居院落
    # 第二轮新增修复
    "马上桥花厅":    "民居",   # 地名含桥字被算法误判为桥梁，实为清代江南大宅
}


# ══════════════════════════════════════════════════════════════
# 主流程
# ══════════════════════════════════════════════════════════════
def main():
    log.info("▶ 深度清洗 buildings.csv")

    df = pd.read_csv(CSV_PATH, encoding="utf-8-sig")
    log.info(f"  读入: {len(df)} 条")

    # ── 1. 修复 climate_zone 乱码 ──────────────────────────
    log.info("  → 修复 climate_zone 字段")
    df["climate_zone"] = df["climate_zone_id"].map(CLIMATE_ZONE_MAP)
    unknown_ids = df["climate_zone_id"][~df["climate_zone_id"].isin(CLIMATE_ZONE_MAP)].unique()
    if len(unknown_ids):
        log.warning(f"    未覆盖的 climate_zone_id: {unknown_ids}，标为 '未知'")
        df["climate_zone"] = df["climate_zone"].fillna("未知")
    log.info(f"    climate_zone 分布:\n{df['climate_zone'].value_counts().to_string()}")

    # ── 2. 修复 bld_type 误标 ──────────────────────────────
    fixed = 0
    for name, correct_type in FIX_TYPE.items():
        mask = df["name"] == name
        if mask.any():
            old = df.loc[mask, "bld_type"].iloc[0]
            df.loc[mask, "bld_type"]   = correct_type
            df.loc[mask, "type_conf"]  = 1.0
            df.loc[mask, "source_tag"] = "人工修复"
            log.info(f"  → 修复 [{name}]: {old} → {correct_type}")
            fixed += mask.sum()
        else:
            log.warning(f"  → 修复目标 [{name}] 不在数据集中（可能已被上游逻辑过滤）")
    log.info(f"  → 共修复 {fixed} 条误标记录")

    # ── 3a. 按名称剔除违规条目（豁免召回项）────────────────
    before = len(df)
    exclude_mask = df["name"].isin(EXCLUDE_NAMES)
    excluded_rows = df[exclude_mask][["name", "bld_type"]].copy()
    df = df[~exclude_mask].copy()
    actually_excluded = before - len(df)

    # ── 3b. 按 num 永久封锁（豁免召回项不受影响）────────────
    before2 = len(df)
    perma_mask = df["num"].isin(PERMA_BLOCK_NUMS) & ~df["num"].isin(RECALL_EXEMPT_NUMS)
    perma_excluded = df[perma_mask][["num", "name", "bld_type"]].copy()
    df = df[~perma_mask].copy()
    if len(perma_excluded):
        log.info(f"  → 永久封锁剔除 {len(perma_excluded)} 条:")
        for _, r in perma_excluded.iterrows():
            log.info(f"      [{r['bld_type']}] {int(r['num'])}.0 {r['name']}")

    log.info(f"  → 违规剔除: {actually_excluded} 条 (目标名单 {len(EXCLUDE_NAMES)} 个，"
             f"实际命中 {len(excluded_rows)} 条)")

    # 打印命中清单
    if len(excluded_rows):
        log.info("  → 实际剔除名录:")
        for _, r in excluded_rows.iterrows():
            log.info(f"      [{r['bld_type']}] {r['name']}")

    # 统计目标名单未命中的（可能本就不在数据中）
    not_found = EXCLUDE_NAMES - set(excluded_rows["name"].tolist())
    if not_found:
        log.info(f"  → 目标名单中未在数据集出现 ({len(not_found)} 个，属正常):")
        for n in sorted(not_found):
            log.info(f"      {n}")

    # ── 4. 最终统计 ────────────────────────────────────────
    log.info("")
    log.info("══════════════════════════════════════════")
    log.info(f"✅ 清洗完成")
    log.info(f"   清洗前: {before} 条")
    log.info(f"   清洗后: {len(df)} 条")
    log.info(f"   净减少: {before - len(df)} 条")
    log.info("")
    log.info("  [最终类型分布]:")
    for bt, cnt in df["bld_type"].value_counts().items():
        log.info(f"    {bt}: {cnt}")
    log.info("")
    log.info("  [climate_zone 分布]:")
    for cz, cnt in df["climate_zone"].value_counts().items():
        log.info(f"    {cz}: {cnt}")
    log.info("══════════════════════════════════════════")

    # ── 5.  覆盖写回 ───────────────────────────────────────
    df.to_csv(CSV_PATH, index=False, encoding="utf-8-sig")
    log.info(f"  → 写回 {CSV_PATH.name}")

    # GeoJSON
    gdf = gpd.GeoDataFrame(
        df,
        geometry=gpd.points_from_xy(df["longitude"], df["latitude"]),
        crs="EPSG:4326",
    )
    gdf.to_file(GEO_PATH, driver="GeoJSON")
    log.info(f"  → 写回 {GEO_PATH.name}")


if __name__ == "__main__":
    main()
