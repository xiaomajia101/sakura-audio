# AdCraft Studio · AI 视频广告创作台

面向甲方的 AI 视频广告方案生成 Web App（MVP）。输入一段产品文案，一键生成：

润色广告文案 → 视频脚本 → 分镜脚本 → 每镜图片提示词 → 每镜视频提示词 → 图片预览 → 视频生成任务 → 一键导出方案包。

**零构建、零依赖**：纯静态页面 + 原生 ES Modules，克隆即可运行，可直接部署到 GitHub Pages / 任意静态托管。

## 本地运行

需要任意静态文件服务器（ES Modules 不支持 `file://` 直接打开）：

```bash
# 仓库根目录执行
python3 -m http.server 8000
# 打开 http://localhost:8000/app/
```

或 `npx serve .`、VS Code Live Server 均可。

打开页面会自动载入一套完整演示案例（降噪耳机 · 科技感 · 30s），可直接给甲方演示。

## 功能一览

| 模块 | 说明 |
| --- | --- |
| Brief 输入 | 原始文案（必填）、产品名、目标用户、产品图上传、6 种视频风格、15/30/60s、中/英文 |
| 产品图修饰 | 甲方上传产品实拍图 → AI 自动修饰（mock 版为按风格的 Canvas 调色），修饰后自动填入产品相关镜头并作为视频生成的首帧输入 |
| 文案润色 | 主标题、正文、卖点、痛点、CTA |
| 脚本生成 | 创意概述、配音/音乐建议、按镜头拆分的完整脚本 |
| 分镜卡片 | 编号、时长、画面、旁白、字幕、情绪、运镜、图片预览、提示词、视频任务状态 |
| 图片生成 | Mock SVG 占位图，可重新生成，也可上传本地图片替换 |
| 视频生成 | 模拟异步任务：pending → generating → done / failed，支持重试与一键全部生成 |
| 导出 | script.md / storyboard.json / image_prompts.md / video_prompts.md / client_brief.md，或整包 ZIP（含分镜图） |

## 目录结构

```
app/
├── index.html              页面骨架
├── css/app.css             完整设计系统（深色 AI SaaS 风格）
└── js/
    ├── main.js             入口：状态管理 + 事件绑定
    ├── ui.js               渲染层
    ├── pipeline.js         生成编排 + 图片/视频提示词构建
    ├── demo.js             内置演示案例
    ├── exporters.js        5 类导出文件生成器
    ├── zip.js              零依赖 ZIP 打包器
    └── providers/          ★ AI Provider Adapter 层 ★
        ├── base.js         接口定义 + 注册表
        ├── config.js       ★ API Key 配置入口 ★
        ├── mock.js         Mock 引擎（当前默认，含内容模板）
        ├── stubs.js        OpenAI / Midjourney / 即梦 / Runway / Kling / Pika 预留桩
        └── index.js        统一出口
```

## 如何接入真实 API

所有 AI 调用都通过 Provider Adapter，UI 层零改动即可切换：

1. **填 Key**：在 `js/providers/config.js` 的 `PROVIDER_CONFIG` 中填入对应服务的 API Key / 端点。
2. **实现 adapter**：在 `js/providers/stubs.js` 中把对应 provider 的方法替换为真实 API 调用，保持与 `base.js` 顶部约定一致的输入输出结构（`mock.js` 是完整参考实现）：
   - 文案/脚本：`generateCopy(brief)`、`generateScript(brief, copy)`
   - 图片：`generateImage(prompt, options) -> { url }`
   - 产品图修饰：`enhanceImage(image, options) -> { url }`（可对接 gpt-image 编辑、即梦图生图等做去背/补光/风格统一）
   - 视频（异步任务模型）：`createVideoTask(prompt, image, options) -> { taskId }`、`getVideoTask(taskId) -> { status, progress, url }`，其中 `image` 为分镜首帧——若甲方上传了产品图，产品相关镜头会自动以修饰后的产品图作为输入
3. **切换生效**：把该 provider 的 `ready` 改为 `true`，并在 `config.js` 的 `ACTIVE_PROVIDERS` 中按能力（text / image / video）指定 provider id。

> ⚠️ 安全提示：这是纯前端项目，API Key 写在前端会暴露给所有访问者。生产环境请把真实调用放在自己的后端代理（云函数 / Cloudflare Worker），前端 adapter 只请求代理地址。

## 已规划可接入的服务

| 能力 | 服务 |
| --- | --- |
| 文案 / 脚本 | OpenAI（也可换 Claude 等，任意实现 TextProvider 接口即可） |
| 图片 | Midjourney、即梦 Dreamina、OpenAI gpt-image |
| 视频 | Runway、Kling 可灵、Pika、即梦 Dreamina |
