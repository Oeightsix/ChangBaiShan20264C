"""
analysis/utils/dynasty.py
朝代标准化工具：原始文本 → 标准朝代名 + 起止年份 + 建造世纪
"""
from __future__ import annotations
import re
from typing import Optional
from .constants import DYNASTY_MAP


def normalize_dynasty(raw: str) -> dict:
    """
    将原始时代文本标准化为结构化字段。

    Returns:
        {
          "dynasty":      标准朝代名（str），
          "year_start":   朝代起始年（int），
          "year_end":     朝代终止年（int），
          "build_century": 建造世纪（int，负数表示公元前），
          "is_multi":     是否跨朝代（bool），
        }
    """
    if not raw or not isinstance(raw, str):
        return _unknown()

    text = raw.strip()

    # 处理跨朝代（含"-"或"至"或"、"）
    is_multi = bool(re.search(r"[-至、~～]", text))

    # 逐条匹配
    for keyword, std_name, y_start, y_end in DYNASTY_MAP:
        if keyword in text:
            century = _year_to_century(y_start)
            return {
                "dynasty":       std_name,
                "year_start":    y_start,
                "year_end":      y_end,
                "build_century": century,
                "is_multi":      is_multi,
            }

    return _unknown()


def _year_to_century(year: int) -> int:
    """年份 → 世纪（公元前为负）"""
    if year >= 0:
        return (year // 100) + 1
    else:
        return -((-year - 1) // 100 + 1)


def _unknown() -> dict:
    return {
        "dynasty":       "未知",
        "year_start":    None,
        "year_end":      None,
        "build_century": None,
        "is_multi":      False,
    }


def building_age(year_start: Optional[int], current_year: int = 2026) -> Optional[int]:
    """估算建筑年龄（年）"""
    if year_start is None:
        return None
    # 取朝代中点作为建造年估算
    return current_year - year_start
