# Progress Log (Newest First)

## 2026-04-19 - 16
- [V3 UI 重构] 实现了 Visual Token 色彩系统 (`tokens.ts`) 并替换了 `variables.css` 的主调色盘。
- [图表重构] 将 `DenseCharts.tsx` 中硬编码的 D3 色彩彻底清除，完全接入基于 Tokens 的 CSS Variables。
- [序章重铸] 新增 `<TemporalPanorama>` 作为全景时间图谱放置在序章的头部区域；完全移除了 `ThemeChapterPrelude.tsx` 中废弃的生存分析空间自相关指标 (Moran's I/GWR)，精简定位为“地理分布总览”。

## 2026-04-19 - 15
- Removed the redundant top banner box ("Chapter XX" and chapter title) from `PlatformArticlePage.tsx` to stop it from rendering duplicate headers at the beginning of each chapter page.

## 2026-04-19 - 14
- Updated chapter titles and roman indices in `chapters.ts` and `platformSite.ts` to exactly match the new V3 structural specifications ("居·栖居之智", "政·治理之序", "极·礼制之巅", etc.).

## 2026-04-19 - 13
- Nav bar title updates: replaced chapter sub-descriptions (e.g. "时间的沉淀", "栖居的智慧") with exact chapter names ("千年木石", "栖居之境", etc.) in `platformSite.ts`.
- Removed "Current Topic" label from page headers in `ThemeChapterFrame.tsx` and `ThemeDataPages.tsx`.
- Optimized the navigation bar position (`top: 5rem` in `.platform-sidebar`) in `platform-shell.css` for better visual alignment.

## 2026-04-19 - 12
- Removed legacy "阅读路径" (reading route), "阅读导览" (reading guide), and all original "Ch1" and "Ch2" references from `ThemeChapterPrelude.tsx` to completely separate it from the previous version of the project.

## 2026-04-19 - 11
- Replaced remaining legacy wording in chapter text blocks (`ThemeChapterPrelude.tsx`, `ThemeChapterTradition.tsx`, `ThemeDataPages.tsx`) with neutral, standalone phrasing.

## 2026-04-19 - 10
- Updated [frontend/src/styles/variables.css](/d:/Personal/Desktop/ChangBaiShan20264C/frontend/src/styles/variables.css) comment wording to remove old-version references.

## 2026-04-19 - 09
- Simplified [frontend/src/components/visualizations/DenseCharts.tsx](/d:/Personal/Desktop/ChangBaiShan20264C/frontend/src/components/visualizations/DenseCharts.tsx) `ChartCard` to stop rendering long description text.

## 2026-04-19 - 08
- Simplified [frontend/src/utils/homeStats.ts](/d:/Personal/Desktop/ChangBaiShan20264C/frontend/src/utils/homeStats.ts) labels/descriptions to minimal neutral copy.

## 2026-04-19 - 07
- Simplified [frontend/src/content/platformSite.ts](/d:/Personal/Desktop/ChangBaiShan20264C/frontend/src/content/platformSite.ts) group and page text to minimal standalone wording.

## 2026-04-19 - 06
- Simplified [frontend/src/pages/PlatformArticlePage.tsx](/d:/Personal/Desktop/ChangBaiShan20264C/frontend/src/pages/PlatformArticlePage.tsx) header text and actions; removed descriptive paragraph and breadcrumb text block.

## 2026-04-19 - 05
- Rebuilt [frontend/src/pages/PlatformSectionPage.tsx](/d:/Personal/Desktop/ChangBaiShan20264C/frontend/src/pages/PlatformSectionPage.tsx) as minimal chapter grid; removed reading-order and summary guidance blocks.

## 2026-04-19 - 04
- Replaced [frontend/src/content/chapters.ts](/d:/Personal/Desktop/ChangBaiShan20264C/frontend/src/content/chapters.ts) metadata schema with minimal fields only; removed guide-question/handoff/evidence/read-time fields.

## 2026-04-19 - 03
- Removed [frontend/src/components/ui/ChapterGuidePanel.tsx](/d:/Personal/Desktop/ChangBaiShan20264C/frontend/src/components/ui/ChapterGuidePanel.tsx) from codebase.

## 2026-04-19 - 02
- Simplified [frontend/src/chapters/ThemeDataPages.tsx](/d:/Personal/Desktop/ChangBaiShan20264C/frontend/src/chapters/ThemeDataPages.tsx): removed guide panel usage, removed section summary rendering, and trimmed step metadata.

## 2026-04-19 - 01
- Rebuilt [frontend/src/chapters/ThemeChapterFrame.tsx](/d:/Personal/Desktop/ChangBaiShan20264C/frontend/src/chapters/ThemeChapterFrame.tsx) to remove chapter guide rendering and keep only essential chapter content blocks.
