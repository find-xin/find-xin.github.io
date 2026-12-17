# find-xin 的个人博客 (Hugo Magazine & Dark Night Theme)

[![Release v1.0.0](https://img.shields.io/badge/Release-v1.0.0-crimson.svg?style=flat-square)](https://github.com/find-xin/find-xin.github.io/releases/tag/v1.0.0)
[![Hugo Extended](https://img.shields.io/badge/Hugo-Extended_v0.166.0+-blue.svg?style=flat-square)](https://gohugo.io/)
[![Python 3](https://img.shields.io/badge/Python-3_Native_Zero_Pip-green.svg?style=flat-square)](https://python.org/)
[![License](https://img.shields.io/badge/License-CC_BY--NC--SA_4.0-orange.svg?style=flat-square)](https://creativecommons.org/licenses/by-nc-sa/4.0/)

本项目是基于 **Hugo Extended (v0.166.0+)** 构建的高性能个人静态博客（杂志风 + 型月夜间美学）。融合了优雅的杂志排版（Magazine Style）、日夜间双重模式平滑切换、全屏沉浸式光影相册、生活微光手记、知识资料库、Giscus 社区留言板及客户端实时全文检索。

博客通过 **GitHub Actions** 自动化持续集成（CI/CD），一旦将修改推送到 `main` 分支，即会自动编译并部署到 **[find-xin.github.io](https://find-xin.github.io/)**。

---

## 目录索引

- [0. 🌟 核心推荐：本地可视化控制台与管理服务](#0--核心推荐本地可视化控制台与管理服务)
  - [0.1 环境与依赖说明（零外部 pip 依赖）](#01-环境与依赖说明零外部-pip-依赖)
  - [0.2 如何启动控制台与服务？（三种便捷方式）](#02-如何启动控制台与服务三种便捷方式)
  - [0.3 控制台六大核心功能模块一览](#03-控制台六大核心功能模块一览)
  - [0.4 在 CachyOS / Arch Linux 上使用（与 macOS 功能对等）](#04-在-cachyos--arch-linux-上使用与-macos-功能对等)
  - [0.5 双机协作流程（macOS ↔ CachyOS）](#05-双机协作流程macos--cachyos)
- [1. 网站核心目录架构](#1-网站核心目录架构)
- [2. 🎨 杂志风美学与前端排版设计规范](#2--杂志风美学与前端排版设计规范)
  - [2.1 气泡悬浮顶栏（Navbar Bubble）](#21-气泡悬浮顶栏navbar-bubble)
  - [2.2 首页 48px 标准垂直留白律动](#22-首页-48px-标准垂直留白律动)
  - [2.3 首篇头条卡片无缝直角接壤（Seamless Lead Card）](#23-首篇头条卡片无缝直角接壤seamless-lead-card)
  - [2.4 单行通栏极简杂志页脚（Single-Row Minimalist Footer）](#24-单行通栏极简杂志页脚single-row-minimalist-footer)
  - [2.5 统一时间字体绝对红线（Non-Serif Standard）](#25-统一时间字体绝对红线non-serif-standard)
  - [2.6 归档纯文本分类与全站标签风格](#26-归档纯文本分类与全站标签风格)
- [3. 发布内容指南](#3-发布内容指南)
  - [3.1 撰写长篇博文（Markdown 文章）](#31-撰写长篇博文markdown-文章)
  - [3.2 记录随想与微光日记（Diary）](#32-记录随想与微光日记diary)
  - [3.3 插入图片与撰写「带图 Markdown」](#33-插入图片与撰写带图-markdown)
  - [3.4 PDF 文档处理（博文展示型 vs 资料库型）](#34-pdf-文档处理博文展示型-vs-资料库型)
  - [3.5 管理多分区相册（摄影 / 日常 / 动漫 · 含拍摄日期）](#35-管理多分区相册摄影--日常--动漫--含拍摄日期)
  - [3.6 从 Obsidian 发布笔记（带 attachments 附件与 WebP 转码）](#36-从-obsidian-发布笔记带-attachments-附件与-webp-转码)
  - [3.7 发布 Jupyter Notebook（.ipynb 原生解析）](#37-发布-jupyter-notebookipynb-原生解析)
- [4. 全站导航、专页与归档体系](#4-全站导航专页与归档体系)
- [5. 本地调试、版本发布与上传 GitHub 操作流程（必读命令）](#5-本地调试版本发布与上传-github-操作流程必读命令)
- [6. 常见问题与避坑提示（含 Slug 命名规范）](#6-常见问题与避坑提示含-slug-命名规范)

---

## 0. 🌟 核心推荐：本地可视化控制台与管理服务

为了告别繁琐的终端命令和手动计算图片比例的烦恼，本项目内置了**零依赖、纯原生运行的桌面级可视化管理后台 2.0** 与全功能服务脚本。

### 0.1 环境与依赖说明（零外部 pip 依赖）
- **零外部 pip 依赖**：后台脚本全部基于 Python 3 标准库（`http.server`、`json`、`subprocess`、`shutil`、`pathlib`）开发，**不需要建立 Python 虚拟环境，不需要运行 `pip install` 安装任何第三方包**，绝对不会污染你的系统环境。
- **双平台原生能力（macOS / Linux）**：
  - 图片尺寸与长宽比：macOS 使用 **`sips`**；Linux 使用 **ImageMagick `identify`**，两者都不可用时自动使用内置的纯 Python 解析器（支持 PNG/JPEG/GIF/WebP）；
  - 文件选择框：macOS 使用 **`AppleScript (osascript)`** 调起访达；Linux 使用 **`zenity`** 或 KDE **`kdialog`**；
  - 打开文件 / 打开链接：macOS 使用 **`open`**；Linux 使用 **`xdg-open`**；
  - 文件定位：macOS 使用 **Spotlight (`mdfind`)**；Linux 使用 **`fd`** 或 `plocate`，再回退到常见目录扫描；
  - 图片压缩优先调用 **`cwebp`**，缺失时回退 ImageMagick，最后才安全保持原图。
- **博客渲染引擎**：Hugo Extended（macOS 通过 Homebrew 安装；CachyOS/Arch 通过 `pacman -S hugo` 安装）。

---

### 0.2 如何启动控制台与服务？（三种便捷方式）

#### 方式一：桌面快捷启动（最推荐 ⭐️）
- **macOS**：在访达（Finder）中直接双击根目录下的 **`启动博客控制台.command`**，会自动启动后台服务并拉起默认浏览器访问控制台。
- **CachyOS / Linux**：运行一次 `bash scripts/setup-cachyos.sh` 后，在应用菜单（开始菜单）搜索 **「有珠之夜 · 博客控制台」** 并点击即可；效果与 macOS 双击 `.command` 完全一致。

#### 方式二：终端全能服务管理脚本（`start.sh`）
根目录内置了功能完备的 `start.sh` 服务控制脚本：
```bash
./start.sh          # 默认启动全套服务（Hugo 预览端口 1314 + 控制台端口 2026）
./start.sh hugo     # 仅启动 Hugo 本地预览服务 (http://localhost:1314/)
./start.sh dash     # 仅启动博客管理控制台 (http://localhost:2026/)
./start.sh status   # 实时查看 Hugo 与控制台的运行状态及端口
./start.sh stop     # 一键安全停止所有博客相关后台进程
./start.sh restart  # 重启全套服务
```

#### 方式三：原生 Python 直接启动
```bash
python3 scripts/dashboard.py
```
启动后在浏览器打开：`http://localhost:2026/`

---

### 0.3 控制台六大核心功能模块一览

#### 1. ✍️ 一键发布文章 / 日记（支持 Markdown、Obsidian 笔记与 Jupyter Notebook）
- **系统原生文件选择**：点击「📂 浏览电脑文件...」直接弹出系统文件选择窗口（macOS 访达 / Linux zenity 或 kdialog），也可复制完整路径粘贴。
- **格式全自动转码**：
  - 自动识别正文与 `attachments/` 中的图片，统一转码为高质量 `.webp` 格式并压缩；
  - 自动转换 Obsidian 双链语法（`![[图片]]`、`[[链接]]`）；
  - 自动将 Jupyter Notebook（`.ipynb`）解析为 Markdown、代码块、终端输出、Pandas 斑马纹表格，并将绘图自动提取为 WebP 保存；
  - 智能注入 KaTeX 数学公式支持，防封面与正文重复显示。
- **发布定制**：自由选择板块（博文 / 日记）、分类、标签、自定义 URL 标识（Slug）或设为草稿。

#### 2. 📚 文章与日记管理（快速编辑、Slug 平滑重命名、草稿上下架）
- **即时检索与状态统计**：实时显示文章与日记总数、草稿数，支持关键词模糊检索。
- **⚡ 快速编辑与 Slug 重定向**：
  - 无需打开源文件，点击「快速编辑」即可直接修改标题、分类、标签、摘要及 **URL 标识（Slug）**；
  - **修改 Slug 零风险**：后台不仅自动重命名文件/目录，还会在文章 Front Matter 中自动写入 Hugo 的 `aliases` 别名重定向，**即便访客或搜索引擎访问旧链接也不会 404**！
  - **更新时间保护**：仅微调标签或分类时，不会破坏正文真实的最后更新时间。
- **草稿上下架与删除**：一键切换公开 / 草稿状态；安全级彻底删除（连带专属附件清理，带二次确认）。

#### 3. 🖼️ 光影相册管理（Gallery Studio · 自动比例与拍摄日期）
- **📸 零门槛添加相片**：
  - 选取本地任意图片，选择分区（🎨 动漫插画 / 📷 摄影大片 / ☕ 生活日常）；
  - 填写作品标题、拍摄日期（自动读取文件元数据或手动填写）及标签；
  - 点击「✨ 自动测量宽高、转码并加入相册」：后台自动测量长宽比（macOS `sips` / Linux ImageMagick 或内置解析器）、转码为 WebP、递增全局编号，并安全写入 `data/gallery.yaml`。
- **图墙瀑布流维护**：一览相册所有作品缩略图与元信息，支持按分类筛选及一键移除。

#### 4. 📂 知识资料库管理（Resources Library）
- **文件与资料归档**：在控制台直接查阅和管理供读者下载的 PDF 报告、学术论文、代码压缩包等资料。
- 自动生成对应下载卡片与阅读链接，保障网站静态资产井井有条。

#### 5. 🚀 Git 部署一键直达
- **Git 状态实时监测**：清晰展示当前分支名称、未提交变更文件清单。
- **免敲命令一键提交**：输入提交说明（Commit Message），点击「🚀 提交并推送到 GitHub」，后台自动执行 `git add .`、`git commit` 与 `git push origin main` 并实时显示终端输出。

#### 6. ⚡ Hugo 本地预览服务控制
- 页面顶部实时显示 Hugo 服务运行状态（端口 1314）。
- 点击「▶️ 启动 Hugo」或「⏹️ 停止服务」即可在后台启停，无需打开多余终端窗口。
- 点击「🌐 本地预览」快速跳转 `http://localhost:1314/`。

---

### 0.4 在 CachyOS / Arch Linux 上使用（与 macOS 功能对等）

项目已完成 macOS / Linux 双平台适配：可视化管理台、相册转码、Obsidian 发布、Jupyter 解析、Git 一键部署、Hugo 实时预览，在 CachyOS 上全部可用。

#### 步骤 1：克隆仓库
```bash
git clone https://github.com/find-xin/find-xin.github.io.git ~/youshu-night
cd ~/youshu-night
```

#### 步骤 2：一键安装依赖
```bash
bash scripts/setup-cachyos.sh
```
脚本会通过 `pacman` 安装并按需校验：

| 软件包 | 用途 |
| --- | --- |
| `hugo` | 渲染博客（官方仓库包即可；GitHub Actions 使用 Extended 0.166.0） |
| `python` | 运行管理控制台 |
| `git` | 版本管理与推送部署 |
| `libwebp` | 提供 `cwebp` 图片转码 |
| `imagemagick` | 图片尺寸测量与转码兜底 |
| `lsof` | 检测 1314 / 2026 端口进程 |
| `xdg-utils` | `xdg-open` 打开文件与浏览器 |
| `xdg-user-dirs` | 自动识别 `~/文档`、`~/桌面`、`~/下载` 等本地化目录 |
| `fd` | 拖拽文件时快速定位路径 |
| `github-cli` | `gh` 完成 GitHub 登录与推送认证 |
| `zenity` / `kdialog` | 原生文件选择框（已有则跳过） |

同时会在应用菜单创建 **「有珠之夜 · 博客控制台」** 启动器。

#### 步骤 3：首次配置 GitHub 认证
```bash
gh auth login          # 选择 GitHub.com → HTTPS → 浏览器登录
gh auth setup-git      # 让 git push 复用 gh 的凭据
```
也可以改用 SSH：
```bash
git remote set-url origin git@github.com:find-xin/find-xin.github.io.git
```

#### 步骤 4：启动
```bash
./start.sh
```
或直接在应用菜单点击 **「有珠之夜 · 博客控制台」**。启动后：
- 管理控制台：`http://localhost:2026`
- Hugo 实时预览：`http://localhost:1314`

> 💡 笔记放在 `~/文档/Notes`（中文 XDG 目录）时无需额外配置，控制台会自动识别；英文 `~/Documents/Notes`、`~/Desktop/Notes` 同样支持。

#### 功能对照表

| 功能 | macOS | CachyOS / Linux |
| --- | --- | --- |
| 文件选择 | 访达（osascript） | zenity 或 kdialog |
| 图片尺寸 | `sips` | ImageMagick `identify` 或内置解析器 |
| 图片转码 | `cwebp` | `cwebp` / ImageMagick |
| 打开文件 | `open` | `xdg-open` |
| 文件定位 | Spotlight `mdfind` | `fd` / `plocate` / 目录扫描 |
| 桌面启动 | 双击 `.command` | 应用菜单 `.desktop` 启动器 |
| 发布上线 | `git push` + GitHub Actions | 完全相同 |

> 💡 本站样式使用纯 CSS 资源管线，不依赖 SCSS，CachyOS/Arch 官方仓库的 `hugo` 可直接使用。GitHub Actions 端固定使用 Hugo Extended 0.166.0 构建，两端渲染结果一致。

---

### 0.5 双机协作流程（macOS ↔ CachyOS）

博客仓库本身通过 GitHub 同步，但**原始 Obsidian 笔记不在这个仓库里**。两台机器协作时建议：

1. **动手前先拉取**：在控制台点击「拉取远程更新」（等价于 `git pull --rebase origin main`），避免基于旧版本修改。
2. **发布后立即推送**：点击「🚀 提交并推送到 GitHub」，GitHub Actions 会自动构建上线。
3. **不要在两台机器同时改同一篇文章**，否则会产生 Git 冲突。
4. **同步 Obsidian 原稿**（可选）：用 Obsidian Sync、Syncthing 或私有 Git 仓库同步你的笔记库。控制台会自动识别 Linux 的 XDG 本地化目录（中文系统下 `~/文档/Notes`、`~/桌面`、`~/下载` 均可），也兼容英文 `~/Documents`、`~/Desktop`；把笔记放在 `~/文档/Notes/` 就能被「近期笔记」扫描到。直接点「浏览电脑文件」选择任意路径同样可以发布。
5. 已发布到 `content/` 的文章、图片、相册数据都在仓库内，会随 `pull` 自动同步到另一台机器。

---

## 1. 网站核心目录架构

了解各个文件夹的职责，有助于快速定位要修改和存放的文件：

```text
youshu-night/
├── content/                     # 内容源文件（全部采用 Markdown 撰写）
│   ├── posts/                   # 深度博文、技术笔记、长文
│   ├── diary/                   # 生活微光、短篇日记、随笔
│   ├── diary-archive/           # 日记归档与分类页面元数据
│   ├── resources/               # 资料库页面（PDF、报告、代码包等）
│   ├── gallery/                 # 相册页面元数据
│   ├── friends/                 # 友链页面
│   └── guestbook/               # 留言板页面
├── static/                      # 静态资源根目录（编译时会被完整复制到网站根目录 /）
│   ├── docs/                    # 存放公开下载的 PDF 文档、报告、资料
│   └── images/                  # 存放全站图片
│       ├── posts/               # 文章封面及正文插图
│       ├── photography/         # 摄影大片原图与 WebP
│       ├── daily/               # 日常生活记录照片
│       ├── friends/             # 友链页 96px 轻量头像
│       └── gallery/             # 动漫/插画/收藏图库（thumbs/ 存放列表页专用缩略图）
├── data/
│   └── gallery.yaml             # 相册数据库（在此登记照片信息、长宽比、标签、拍摄日期与分类）
├── layouts/                     # Hugo 页面模板（HTML）
│   ├── _default/                # 默认文章与列表模板（含底栏爱心与淡雅更新时间）
│   ├── diary/                   # 日记列表与单页模板
│   ├── gallery/                 # 相册展示模板
│   └── partials/                # 公共模块（气泡导航、极简页脚、灯箱 Lightbox、留言板等）
├── assets/                      # 前端样式与脚本（CSS / JS）
│   ├── css/                     # 杂志风格样式 (magzine-original.css, magzine-hugo.css, diary.css)
│   └── js/                      # 相册交互 (gallery.js)、主题切换、搜索等
├── scripts/                     # 本地自动化与控制台脚本
│   ├── dashboard.py             # 博客桌面管理控制台后端
│   ├── publish_obsidian.py      # Obsidian / Jupyter Notebook / Markdown 一键转换发布脚本
│   └── setup-cachyos.sh         # CachyOS/Arch 一键环境安装脚本（生成应用菜单启动器）
├── hugo.toml                    # 博客全局配置文件
├── start.sh                     # 服务管理 Shell 脚本（macOS / Linux 通用）
├── 启动博客控制台.command         # macOS 桌面双击启动文件
└── .github/workflows/pages.yml  # GitHub Actions 自动构建与部署脚本
```

---

## 2. 🎨 杂志风美学与前端排版设计规范

为了保证整座博客始终呈现出如同高级纸质杂志般的纯净美学与型月夜间沉浸质感，全站严格恪守以下前端工程红线：

### 2.1 气泡悬浮顶栏（Navbar Bubble）
- **悬浮胶囊形态**：顶栏采用 `.header.navbar-bubble` 结构，浮动于页面上方，带有平滑的大圆角与微投影。
- **毛玻璃高斯模糊**：背景融合 `backdrop-filter: blur(16px)`，在深浅色模式下分别自适应半透明质感，滚动时文字自然沉入其下。
- **纯粹文字 Logo**：剔除任何不必要的星星字符与脉冲干扰，保留纯净的博主名称与微动效。
- **快捷交互**：内置全局 `⌘K` 键盘直达极速搜索，支持昼夜模式无感知瞬间切换。

### 2.2 首页 48px 标准垂直留白律动
- **严谨的数学律动**：从 **名片英雄卡 ➜ 最新文章 ➜ 生活微光 ➜ 光影切片 ➜ 页脚**，所有主要大板块之间的上下呼吸间距统一锁定为 **48px**（移动端平滑自适应为 **36px**）。
- **告别断层留白**：杜绝局部元素（如文章栅格与手记标题之间）累加多余的内边距，全站视觉流淌如丝般顺滑。

### 2.3 首篇头条卡片无缝直角接壤（Seamless Lead Card）
- **卡片外围自然圆角**：卡片容器采用 `border-radius: var(--radius-lg)` 与 `overflow: hidden`，四个外侧顶点平滑过渡。
- **内部图片无缝直角**：首篇大图位于左侧半区，与右侧文字正文接壤处声明 `border-radius: 0 !important`，彻底杜绝图片右上角内凸产生的圆弧缝隙伪影。

### 2.4 单行通栏极简杂志页脚（Single-Row Minimalist Footer）
- **极度克制收窄**：摒弃多列表头与冗长金句，高度从 ~250px 大幅压缩至 **~50px**，留白充足无压迫感。
- **结构一目了然**：
  - **左侧**：站点标题与极简版权信息（`© 2026 find-xin · 基于 Hugo 构建`）。
  - **右侧**：平铺排列核心纯文本链接（文章 ｜ 日记 ｜ 归档 ｜ 相册 ｜ 资料库 ｜ 友链 ｜ 留言 ｜ GitHub ｜ RSS）。
- **零杂质设计**：严格杜绝闪烁星星、双徽标与重复的回到顶部链接。

### 2.5 统一时间字体绝对红线（Non-Serif Standard）
全站所有日期与时间元素（文章发布/更新时间、日记卡片时间、相册拍摄日期、归档时间轴日期、搜索结果日期、资料库日期等），**全部统一使用系统标准无衬线字体**：
```css
time,
.post-date,
.article-date,
.archive-date,
.diary-card-date,
.home-diary-meta time,
.album-card-date,
.spotlight-item-date,
.res-date,
.footer-copyright {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", sans-serif !important;
  font-variant-numeric: tabular-nums;
  -webkit-font-smoothing: antialiased;
}
```
> ⚠️ **严禁**在任何日期或版权元素上滥用等宽代码字体（`monospace`）或衬线字体。

### 2.6 归档纯文本分类与全站标签风格
- **归档纯文本分类**：文章分类与日记分类链接均采用纯文本样式（深色/浅色自适应），去除背景胶囊与刺眼标红。
- **全站标签风格**：日记卡片与文章卡片标签统一为轻盈优雅的 `#标签名` 纯文本超链，交互更自然。

---

## 3. 发布内容指南

### 3.1 撰写长篇博文（Markdown 文章）

博文存放在 `content/posts/` 目录下。

#### 步骤 1：新建文章文件
可以在编辑器中创建文件，或通过终端快速创建：
```bash
hugo new content/posts/my-new-article.md
```

#### 步骤 2：编辑文章头部参数（Front Matter）
打开新建的文件，顶部在两行 `---` 之间填写元数据：

```yaml
---
title: '如何构建优雅的静态博客'
date: 2026-10-02T14:00:00+08:00
lastmod: 2026-10-02T18:30:00+08:00     # 最后更新时间（可选，会自动显示在文末右侧）
draft: false                          # false 正式发布；true 为本地草稿
summary: '本文记录了博客的设计思考与架构迁移全过程。' # 首页卡片与搜索摘要
cover: '/images/posts/my-cover.webp'   # 封面图路径（留空则显示极简纯文字卡片）
pinned: false                         # 设置为 true 会在首页卡片显示“置顶”星标
categories: ['技术']                  # 分类
tags: ['Hugo', '前端', 'Web']          # 标签
slug: 'building-elegant-static-blog'  # URL 路径标识（建议全小写英文与短横线）
---
```

#### 步骤 3：编写正文
- **自动目录**：正文中使用 `## 二级标题`、`### 三级标题`，页面左侧会自动生成悬浮可折叠的目录导航。
- **时间与排版**：文章头部会自动展示精确到小时的发布时间；文末呈现居中的点赞爱心与靠右对齐的淡雅更新时间。

---

### 3.2 记录随想与微光日记（Diary）

日记存放在 `content/diary/` 目录下，适合短篇生活记录、碎片随感。

```yaml
---
title: '秋日傍晚的滨江漫步'
date: 2026-10-02T19:30:00+08:00
draft: false
diary_categories: ['日常生活']        # 日记专属分类
mood: '惬意'                          # 心情标签（可选，如：惬意 / 晴朗 / 沉思）
location: '徐汇滨江'                  # 地理位置（可选）
cover: '/images/daily/autumn-walk.webp'
tags: ['散步', '秋天', '日常生活']
likes: 6                             # 初始点赞数
---

正文记录今天的心情与生活切片……
```

日记会自动汇总至首页下方的「生活微光」卡片、日记专页（`/diary/`）、日记归档（`/diary-archive/`）及全站搜索中。

---

### 3.3 插入图片与撰写「带图 Markdown」

#### 1. 规范与存放位置
- **推荐格式**：首选 **`.webp`**（体积小、加载迅速、画质无损），也支持 `.png`、`.jpg` 等。
- **命名规范**：使用小写英文字母、数字和减号 `-`（如 `tokyo-night.webp`），禁止空格和特殊符号。
- **物理路径与引用路径区别**：
  - 存放物理路径：`static/images/posts/my-pic.webp`
  - Markdown 中引用：`/images/posts/my-pic.webp`（**切勿带有 `static` 前缀**）。

#### 2. Markdown 引用语法
```markdown
<!-- 标准语法 -->
![图片描述](/images/posts/my-pic.webp)

<!-- 带标题说明 -->
![秋日晨光](/images/posts/my-pic.webp "摄于世纪公园")
```

---

### 3.4 PDF 文档处理（博文展示型 vs 资料库型）

根据使用场景，博客对 PDF 提供了两种清晰的展示方案：

#### 场景 A：博文展示型 PDF（仅作为文章正文展示，不进资料库）
如果你写了一篇博文，其核心内容就是一份 PDF（如一份调研报告或演讲 PPT），希望读者直接在博文页面内阅读并提供下载：
- **放置路径**：放在该文章的 `attachments/` 目录或 `static/docs/` 下。
- **在博文正文中内嵌预览**：
  ```html
  <div style="margin: 2rem 0; width: 100%;">
    <iframe src="/docs/my-report.pdf" width="100%" height="680px" style="border: 1px solid var(--border-color); border-radius: 8px; background: #fff;">
      <p>您的浏览器暂不支持内嵌预览，请 <a href="/docs/my-report.pdf">点击此处下载 PDF</a> 查看。</p>
    </iframe>
  </div>
  ```
- **提供精美胶囊下载链接**：
  ```markdown
  👉 [📄 点击下载/阅读《完整报告》(PDF)](/docs/my-report.pdf)
  ```

#### 场景 B：公共资料库型 PDF（面向全站公开资料分享）
如果是公共参考资料、开源书籍、课程讲义，希望归档在博客的「资料库」栏目供所有人检索下载：
- 将文件放入 `static/docs/`；
- 在资料库管理面板登记或在 `content/resources/` 中归类，即可自动展示在全站资料库清单中。

---

### 3.5 管理多分区相册（摄影 / 日常 / 动漫 · 含拍摄日期）

全站相册页面（`/gallery/`）与首页「光影切片」共享数据源 `data/gallery.yaml`：
- **首页光影切片**：点击任意照片**直接在当前页面原地唤起全屏大图灯箱（Lightbox）**，支持键盘左右键切图与 Esc 退出，无需跳转页面。
- **相册三大分区**：`photography`（摄影）/ `daily`（日常）/ `anime`（动漫）。

#### 手动在 `data/gallery.yaml` 添加照片记录：
```yaml
- image: /images/photography/shanghai-tower.webp   # 图片访问路径（灯箱大图）
  thumb: /images/photography/thumbs/shanghai-tower.webp # 可选：网格缩略图（控制台会自动生成）
  category: photography                          # 分区：photography | daily | anime
  ratio: 1.5                                     # 图片长宽比（宽 ÷ 高），如 3:2 为 1.5
  number: "44"                                   # 唯一递增编号（双引号包裹）
  caption: '上海中心 · 暮色云端'                 # 图片标题
  date: "2026-10-02"                             # 拍摄日期（YYYY-MM-DD）
  tags: ['城市', '建筑', '夜景']                  # 标签列表
  original: /images/photography/shanghai-tower.webp # 原图访问路径
```

> 💡 **提示**：推荐使用控制台的「光影相册管理」，点选图片即可自动由系统完成比例测量、WebP 转码、640px 网格缩略图生成与 YAML 写入，免去手动操作（列表页只加载缩略图，灯箱内才按需加载完整大图）。

---

### 3.6 从 Obsidian 发布笔记（带 attachments 附件与 WebP 转码）

Obsidian 习惯使用 `attachments/` 文件夹管理图片，博客通过 **Page Bundle** 架构完美无缝兼容：

#### 自动化发布脚本：
```bash
# 发布为长篇博文（Post）
python3 scripts/publish_obsidian.py "$HOME/Documents/Obsidian/我的笔记.md"

# 发布为生活日记（Diary）
python3 scripts/publish_obsidian.py "$HOME/Documents/Obsidian/今日随笔.md" --type diary

# 自定义 Slug、分类与标签
python3 scripts/publish_obsidian.py "/path/to/note.md" \
  --slug deep-learning-notes \
  --category "技术" \
  --tags "AI,深度学习,Python"
```

#### 脚本自动完成的优化工作：
1. **自动 WebP 转码**：自动调用系统 `cwebp` 将 `.png` / `.jpg` 转码为 `.webp` 并压缩，减小体积。
2. **语法智能转换**：将 `![[Pasted image.png]]` 转换为标准 Markdown，将 PDF 嵌入转换为阅读卡片，自动去除多余的双链语法。
3. **文件名防乱码**：含空格或中文的附件文件名自动净化为安全的 Web 文件名。
4. **公式与换行**：自动识别数学公式开启 KaTeX 支持，开启 `hardWraps: true` 保证排版与 Obsidian 完全一致。

---

### 3.7 发布 Jupyter Notebook（.ipynb 原生解析）

无需安装任何第三方大型依赖，直接原生支持将 Jupyter Notebook 发布为博客文章：

```bash
python3 scripts/publish_obsidian.py "/path/to/data_analysis.ipynb" \
  --slug data-analysis-lab \
  --category "数据科学" \
  --tags "Python,Pandas,Matplotlib"
```

- **代码与高亮**：提取 Python 代码单元格，支持高亮与一键复制；
- **绘图自动转码**：Matplotlib / Seaborn 渲染的 Base64 图表自动保存为 WebP 并提取为文章封面；
- **表格与终端**：Pandas DataFrame 自动转化为斑马纹表格，标准输出包装为终端样式；
- **数学公式**：LaTeX 数学符号自动通过 KaTeX 极速渲染。

---

## 4. 全站导航、专页与归档体系

博客具备层级清晰的栏目导航与归档体系（可在顶部导航栏直接访问）：

| 页面板块 | 访问路径 | 涵盖内容与作用 |
| :--- | :--- | :--- |
| **首页** | `/` | 英雄名片卡、最新文章流、生活微光手记、光影切片全屏灯箱 |
| **文章专页** | `/posts/` | 专属深度长文列表页，支持分类即时筛选、阅读统计与杂志质感卡片呈现 |
| **日记专页** | `/diary/` | 专属生活微光手记页，瀑布流卡片、心情与点赞互动 |
| **文章归档** | `/archive/` | 按年份时间轴清晰列出全站所有深度长文 |
| **日记归档** | `/diary-archive/` | 专属于日记的优雅时间轴，按年份沉淀生活碎片 |
| **相册专页** | `/gallery/` | 摄影 / 日常 / 动漫三分区展示，含拍摄日期与大图灯箱 |
| **资料库** | `/resources/` | 公开 PDF 文档、学术报告与代码包下载阅读 |
| **友人帐** | `/friends/` | 友情链接展示与互动卡片 |
| **留言板** | `/guestbook/` | 基于 Giscus (GitHub Discussions) 的沉浸式评论社区 |
| **文章分类** | `/categories/` | 按技术、读书、随笔等主题分类汇总文章 |
| **日记分类** | `/diary_categories/` | 日记专属分类聚合（日常生活、折腾记录、灵感随想等） |
| **全站标签** | `/tags/` | 汇聚博文与日记的所有标签云，支持快速交叉检索 |

---

## 5. 本地调试、版本发布与上传 GitHub 操作流程（必读命令）

日常写博客、调试样式或部署更新的标准工作流程：

### 步骤 1：本地启动预览（实时热重载）
```bash
./start.sh hugo
# 或者手动执行：
hugo server -D --port 1314 --bind 127.0.0.1 --disableFastRender
```
浏览器打开：**`http://localhost:1314/`**，修改并保存文件时浏览器会自动刷新同步。

### 步骤 2：发布前编译检查
在确认内容无误准备正式上线前，在终端执行一次编译验证：
```bash
hugo --minify
```
若输出 `Total in XX ms` 且无任何红色 Error，说明语法和路径完全正确。

### 步骤 3：提交修改并推送到 GitHub
```bash
# 1. 查看改动的文件
git status

# 2. 暂存所有变更
git add .

# 3. 提交说明
git commit -m "feat: 发布新博文与更新相册"

# 4. 推送到远程主分支
git push origin main
```
> 💡 也可直接在控制台的「🚀 部署到 GitHub」面板中单键完成上述 Git 流程。

### 步骤 4：创建正式发布版本（GitHub Release）
当完成重大更新或版本发布时，推荐打上规范的 Git Tag：
```bash
# 创建附注标签
git tag -a v1.0.0 -m "Release v1.0.0: 有珠之夜正式发布版"

# 将标签推送到 GitHub（GitHub 将自动创建 Release）
git push origin v1.0.0
```

### 步骤 5：验证线上发布
1. 访问 GitHub 仓库主页：[https://github.com/find-xin/find-xin.github.io](https://github.com/find-xin/find-xin.github.io)
2. 点击顶部的 **Actions** 标签页，查看 `Deploy Hugo site to Pages` 工作流运行状态（约 30 秒至 1 分钟）。
3. 部署成功后，访问线上博客：**[https://find-xin.github.io/](https://find-xin.github.io/)**。
   - 若未及时显示，请按 `Cmd + Shift + R` (Mac) 或 `Ctrl + F5` (Windows) 强制清除浏览器缓存刷新。

---

## 6. 常见问题与避坑提示（含 Slug 命名规范）

### 1. 关于文章 Slug（URL 路径标识）的规则与建议
Slug 是文章在网址中的“唯一英文代号”（如 `https://域名/posts/my-slug/`）：
- **禁止字符**：严禁包含 `/ \ : * ? " < > | # %` 等特殊符号及空格，禁止以点 `.` 开头；
- **同一板块内唯一**：同在文章分类下的 Slug 不能重复，防止文件冲突；
- **强烈不建议使用中文 Slug**：虽然支持中文，但分享到微信、QQ 或外部平台时，中文会被编码成很长的 `%E5%8C%97%E4%BA%AC...` 乱码；
- **最佳推荐格式**：**全小写英文字母 + 数字 + 中划线 `-`**（如 `hugo-theme-guide`、`autumn-walk-2026`）；
- **改了 Slug 会 404 吗？**：在控制台快速编辑修改 Slug 时，系统会自动写入 Hugo 的 `aliases` 别名配置，访问旧链接会自动跳转到新链接，旧链接绝不失效！

### 2. 为什么图片无法显示，提示 404？
- 检查 Markdown 中的路径是否误写了 `static/` 前缀。电脑里的 `static/images/a.webp`，在 Markdown 里面一定要写成 `/images/a.webp`；
- Linux 服务器对字母大小写严格敏感，确保路径中的大小写与实际文件名一致。

### 3. 为什么本地看得到文章，推送到 GitHub 线上却找不到？
- 检查文章 Front Matter 开头的 `draft:` 字段。处于草稿状态（`draft: true`）的文章线上会自动隐藏，发布前需改为 `draft: false`。

### 4. 如何修改网站全局信息（标题、头像、介绍等）？
- 博客全站全局参数集中在项目根目录的 **`hugo.toml`** 文件中。包括网站标题（`title`）、作者名称、头像（`avatar`）、导航菜单项、留言板 Giscus 配置等均可在此直接修改。
