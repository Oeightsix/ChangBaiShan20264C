"""
从现有图片目录 + Layer 1 实体层生成 Layer 3 媒体层。
扫描 frontend/public/images/ 下所有图片，建立媒体注册表。
每张图关联到具体对象，区分图片用途。
未能自动关联的图片标记 entity_id 为空，等待人工补全。
"""
import json
import os
import re

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
L3 = os.path.join(BASE, "layer3_media")
os.makedirs(L3, exist_ok=True)
IMG_ROOT = os.path.join(BASE, "..", "frontend", "public", "images")

# 图片用途映射规则
PURPOSE_HINTS = {
    "标准照": "cover",
    "俯瞰": "cover",
    "远景": "cover",
    "全景": "cover",
    "实景": "cover",
    "航拍": "cover",
    "长景": "panorama",
    "横向": "panorama",
    "细部": "detail",
    "柱头": "detail",
    "石雕": "detail",
    "拱券": "detail",
    "木雕": "detail",
    "格扇": "detail",
    "瓦当": "detail",
    "砖雕": "detail",
    "斗拱": "detail",
    "斗栱": "detail",
    "铺作": "detail",
    "剖面": "section",
    "平面": "plan",
    "平面图": "plan",
    "轴测": "plan",
    "布局": "plan",
    "测绘": "plan",
    "图样": "diagram",
    "示意": "diagram",
    "构件": "diagram",
    "受力": "diagram",
    "画像": "portrait",
    "内院": "interior",
    "内环": "interior",
    "天井": "interior",
    "巷道": "streetscape",
    "街巷": "streetscape",
    "匾额": "detail",
}

# 模块 → 默认 entity 前缀
MODULE_PREFIX = {
    "bridge": "bridge",
    "craft": "tradition",
    "dwelling": "dwelling",
    "government": "yamen",
    "palace": "palace",
    "hero": "hero",
    "source-assets": "source",
}


def guess_purpose(filename):
    for hint, purpose in PURPOSE_HINTS.items():
        if hint in filename:
            return purpose
    return "general"


def scan_images():
    """扫描图片目录，返回 (module, filename, rel_path) 列表"""
    results = []
    for module_dir in sorted(os.listdir(IMG_ROOT)):
        module_path = os.path.join(IMG_ROOT, module_dir)
        if not os.path.isdir(module_path):
            continue
        for fname in sorted(os.listdir(module_path)):
            if fname.startswith("."):
                continue
            ext = os.path.splitext(fname)[1].lower()
            if ext not in (".jpg", ".jpeg", ".png", ".svg", ".webp"):
                continue
            rel_path = f"/images/{module_dir}/{fname}"
            results.append((module_dir, fname, rel_path))
    return results


print("扫描图片目录...")
all_images = scan_images()
print(f"  发现 {len(all_images)} 张图片\n")

# 生成媒体注册表
media_registry = []
for i, (module, fname, rel_path) in enumerate(all_images):
    name_no_ext = os.path.splitext(fname)[0]
    purpose = guess_purpose(name_no_ext)
    media_registry.append({
        "id": f"img-{i+1:04d}",
        "module": module,
        "filename": fname,
        "path": rel_path,
        "purpose": purpose,
        # 待补：关联到具体实体
        "entity_id": "",
        "entity_name": "",
        "alt_text": name_no_ext,
        "is_primary": False,
        # 待补
        "source_note": "",
        "license": "",
        "width_px": None,
        "height_px": None,
    })

with open(os.path.join(L3, "media_registry.json"), "w", encoding="utf-8") as f:
    json.dump(media_registry, f, ensure_ascii=False, indent=2)
print(f"media_registry.json: {len(media_registry)} 条")

# 按模块统计
from collections import Counter
module_counts = Counter(m["module"] for m in media_registry)
purpose_counts = Counter(m["purpose"] for m in media_registry)
print("\n按模块统计:")
for mod, cnt in sorted(module_counts.items()):
    print(f"  {mod}: {cnt}")
print("\n按用途统计:")
for pur, cnt in sorted(purpose_counts.items()):
    print(f"  {pur}: {cnt}")

print("\nLayer 3 全部完成")
