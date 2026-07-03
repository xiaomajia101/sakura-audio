# AdCraft Studio Desktop · AI 视频广告创作台（桌面版）

面向甲方交付的桌面版 AI 视频广告生成器 MVP。

**技术栈**：Tauri 2 + Rust ｜ React 18 + TypeScript + Tailwind CSS 4 + Vite

输入一段产品文案，一键生成：润色广告文案 → 视频脚本 → 分镜脚本 → 每镜图片/视频提示词 → 图片预览（产品图上传 + AI 修饰）→ 视频生成任务 → 一键导出完整方案包。

## 快速开始

```bash
cd desktop
npm install

# 桌面开发模式（需要 Rust 工具链，https://tauri.app/start/prerequisites/）
npm run tauri dev

# 打包安装包（Windows .msi / macOS .dmg / Linux .deb+.AppImage）
npm run tauri build

# 纯浏览器模式（无 Rust 也能跑，自动降级为 localStorage + ZIP 下载）
npm run dev          # http://localhost:1420
```

Linux 需要系统依赖：`libwebkit2gtk-4.1-dev libgtk-3-dev librsvg2-dev`。

打开应用即自动载入完整演示案例（降噪耳机 · 科技感 · 30s · 含产品图），可直接给甲方演示；生成过的项目会自动保存，下次启动自动恢复。

## 架构与职责划分

```
desktop/
├── src/                        React + TS 前端
│   ├── components/             UI 组件（Topbar / BriefPanel / 分镜卡 / 导出区…）
│   ├── lib/
│   │   ├── content.ts          Mock 内容引擎（6 风格 × 3 时长 × 中英文模板）
│   │   ├── providers.ts        前端 Provider 接口 + Mock 实现（图片/视频/修饰）
│   │   ├── pipeline.ts         生成编排 + 图片/视频提示词构建
│   │   ├── exporters.ts        5 类导出文件内容生成
│   │   ├── tauri.ts            ★ Tauri 桥接层（含浏览器降级）★
│   │   └── demo.ts / zip.ts / toast.ts
│   └── App.tsx                 状态编排
└── src-tauri/                  Rust 后端
    ├── src/commands.rs         项目保存/恢复、方案包导出、config.json 读写
    ├── src/providers.rs        ★ 真实 AI API 的 Rust Adapter（接入点）★
    ├── tauri.conf.json         窗口 / 打包配置
    └── capabilities/           权限声明（dialog / opener）
```

| 层 | 职责 |
| --- | --- |
| **Rust** | 本地项目持久化（app data 目录）、导出方案包写盘（含 base64 图片解码）、`config.json` 配置读写、真实 AI API adapter（无 CORS 限制、Key 不进前端） |
| **前端 TS** | UI、Mock 生成引擎（文案/脚本/占位图/视频任务状态机/Canvas 产品图修饰）、提示词构建 |

## 功能一览

- **Brief 输入**：原始文案（必填）、产品名、目标用户、产品图上传、6 种风格（高端/口播/科技/情绪/带货/品牌）、15/30/60s、中/英文
- **产品图 AI 修饰**：上传后自动按所选风格做商业调色（mock 为 Canvas 实现），修饰后自动填入产品相关镜头并作为视频生成首帧
- **文案策略**：主标题、正文、卖点、痛点、CTA
- **视频脚本**：创意概述、配音/音乐建议、逐镜头脚本表
- **分镜卡片**：编号、时长、画面、旁白、字幕、情绪、运镜、图片预览（重新生成/用产品图/上传替换）、可折叠提示词（一键复制）
- **视频任务**：pending → generating → done / failed 状态机，失败可重试，一键全部生成
- **导出**：`script.md` / `storyboard.json` / `image_prompts.md` / `video_prompts.md` / `client_brief.md`，方案包导出到本地目录（含 `images/` 分镜图与 `assets/` 产品图），导出后自动在文件管理器中显示

## 如何接入真实 API（OpenAI / Runway / Kling / Pika / Midjourney / 即梦）

**1. 填 API Key** — 首次运行后，应用配置目录会自动生成 `config.json` 模板：

| 平台 | 路径 |
| --- | --- |
| Windows | `%APPDATA%\com.adcraft.studio\config.json` |
| macOS | `~/Library/Application Support/com.adcraft.studio/config.json` |
| Linux | `~/.config/com.adcraft.studio/config.json` |

```json
{
  "active_providers": { "text": "mock", "image": "mock", "video": "runway" },
  "providers": {
    "openai": { "api_key": "sk-...", "base_url": "https://api.openai.com/v1", "model": "gpt-4o" },
    "runway": { "api_key": "key_..." }
  }
}
```

**2. 实现 Rust adapter** — `src-tauri/src/providers.rs` 中每个服务都有独立模块与注释指引（在 `Cargo.toml` 启用 `reqwest`/`tokio` 依赖），按统一约定实现：

- `text`：`generate_copy` / `generate_script`
- `image`：`generate_image` / `enhance_image`（产品图修饰）
- `video`：`create_video_task` / `get_video_task`（异步任务模型）

输入输出 JSON 结构与前端 `src/types.ts` 一一对应，`src/lib/providers.ts` 的 Mock 是完整参考实现。

**3. 前端路由** — 把 `src/lib/providers.ts` 的 `activeProvider()` 按 config 路由到 `aiInvoke()`（`src/lib/tauri.ts` 已封装好 `ai_invoke` 命令调用），Mock 之外的调用自动走 Rust。

## 与 Web 版（`../app/`）的关系

`app/` 是零构建的纯静态 Web 版（GitHub Pages 可直接部署，适合发链接演示），桌面版与其共享同一套设计语言与内容模板，另有本地持久化、目录导出、Rust adapter 层等桌面能力。
