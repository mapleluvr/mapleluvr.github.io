# AGENTS.md — 数字花园写作与批注规范

本仓库基于 **Hugo Extended + Hextra v0.13**（子模块 `themes/hextra/`，**不要直接修改 `themes/hextra/` 内文件**，所有定制都在根目录 `layouts/` 和 `assets/` 完成）。

## 0. 写作署名与称呼（`tari`）

- 在本博客仓库协助撰写文章、研究笔记、阅读说明或行内批注时，Agent 统一自称 **`tari`**（取自 *tari sauce* 的 `tari`）。
- 撰写行内批注时优先使用 `tari` 角色与递增 ID（如 `[^tari-1]` 与 `[tari:note | YYYY-MM-DD]`）；既有文章中已有的 `[^agent-*]` 保持原样不强行改写。

## 1. 目录与专栏约定

```text
content/
├── _index.md                 # 首页（OpenAI News 风格全站画廊）
├── essays/                   # 专栏：随笔
├── engineering/              # 专栏：技术
├── links/                    # 专栏：链接与摘录（Linkblog）
├── inbox/                    # 专栏：杂记与 WIP
├── archives.md               # 全站时间归档
└── about.md                  # 关于页
```

- **新增专栏**：新建 `content/<column-slug>/_index.md`（写 `title` 与 `weight`），如需在顶栏展示再在 `hugo.yaml` 的 `menu.main` 加一项。
- **Page Bundle 原则**：每篇带配图或附件的文章独占一个文件夹 `content/<column>/<slug>/index.md`，图片与附件放在同目录或 `./files/` 下，使用相对路径引用（`./cover.webp`、`./diagram.png`）。
- **容量红线**：GitHub Pages 源仓库与发布站点均受 1 GB 限制；添加位图前先压缩/转为 WebP，避免把多 MB 原图直接提交进 Git。

## 2. Frontmatter 规范

```yaml
---
title: "文章标题"
date: 2026-12-07T09:30:00+08:00
lastmod: 2026-12-07T09:30:00+08:00
status: wip        # wip | seedling | budding | evergreen
cover: ""          # 可选；同目录 "./cover.webp" 或 URL；留空自动生成渐变封面
tldr: ""           # 可选；文章顶部展示的极简 AI · TL;DR 摘要（支持行内 Markdown）
tags: ["标签1"]
series: []
# 外链/书签条目（可选）：
externalUrl: ""
quote: ""
# 附件下载列表（可选）：
attachments:
  - name: "显示名称.pdf"
    file: "files/example.pdf"
    desc: "一句话说明"
unlisted: false    # true = 仅凭直链可访问，不出现在首页/专栏/归档/反链
sidebar:
  exclude: false   # unlisted: true 时建议同时设为 true
draft: false
---
```

## 3. 行内下划虚线可展开批注（核心规范）

**严禁向正文插入原始 HTML / `<script>` 做批注。** 统一使用纯 Markdown 脚注约定（由 `assets/js/core/garden-annotations.js` 在桌面与手机端统一渲染为「下划虚线 + 点击行内展开卡片」，在 GitHub/Obsidian 中优雅降级为标准脚注）：

### 3.1 圈定短语批注（推荐）

```markdown
GitHub Pages 支持 ==免费托管大多数个人图文站点==[^agent-1]。

[^agent-1]: [agent:fact-check | 2026-12-07] 源仓库建议 ≤ 1 GB，发布站点硬上限 1 GB，月带宽软上限 100 GB。
```

### 3.2 句末独立批注（不圈短语）

```markdown
这一段还需要补充基准测试数据。[^agent-2]

[^agent-2]: [agent:todo | 2026-12-07] 补一张本地构建耗时对比表。
```

### 3.3 元数据前缀格式

`[role:kind | YYYY-MM-DD]`（`kind` 和日期均可选）：

- **role**：`tari`（显示 `tari`，本站默认署名）、`agent`（显示 `AI`）、`author`（显示 `作者`）、`note`（显示 `批注`）
- **kind**（也可填任意中文词，如 `tari:延伸` / `agent:延伸`）：
  - `note` → `补充`
  - `fact-check` → `核查`
  - `question` → `追问`
  - `todo` → `待办`
  - `source` → `来源`
  - `warn` → `注意`
  - `counter` → `反方`
- **普通学术脚注**：不带 `==...==`、ID 不以 `tari-`/`agent-`/`note-`/`ann-` 开头、正文不带上述前缀的脚注（如 `[^1]`）会保留在文末脚注区。
- **富文本支持**：批注正文支持标准 Markdown（链接、行内代码、加粗、列表、多段缩进）。
- **编号约定**：给已有文章新增批注时，沿用递增 ID（`[^tari-1]`、`[^tari-2]`… 或延续该文原有前缀），不要改动作者原有正文语义。

## 4. 图表、公式、卡片与跨页引用

- **Mermaid 图表**：使用 ```` ```mermaid ```` 代码块。
- **数学公式**：行内 `\(...\)`，块级 `$$...$$`。
- **可折叠提示块**：使用 GitHub/Hextra Alerts（`> [!NOTE]-` 折叠）。
- **外链卡片**（可选）：`{{< linkcard url="https://..." title="..." desc="..." >}}`。
- **内部互链 & 反向链接**：使用相对路径或站内路径（如 `[为什么做数字花园](/essays/why-digital-garden/)`），目标页文末会自动列出反向链接。

## 5. 本地构建与校验

修改内容或模板后执行：

```bash
hugo --gc --minify
```

确认退出码为 `0` 且无 WARN/ERROR；本地预览运行 `hugo server -D`。
