# 本仓库内容

## 1. AdCraft Studio Desktop · 桌面版 AI 视频广告生成器（`desktop/`）

Tauri 2 + Rust + React + TypeScript + Tailwind 的桌面应用（Windows / macOS / Linux）。
支持本地项目保存、方案包导出到目录、Rust 侧真实 AI Provider Adapter 预留。

```bash
cd desktop && npm install && npm run tauri dev
```

详见 [`desktop/README.md`](desktop/README.md)（含 API Key 配置位置与真实 API 接入步骤）。

## 2. AdCraft Studio · Web 版（`app/`）

面向甲方的 AI 视频广告方案生成 Web App（MVP）：输入产品文案，一键生成润色文案、视频脚本、分镜、图片/视频提示词，并导出完整方案包。

本地运行：

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000/app/
```

详细说明（含接入真实 API / API Key 配置位置）见 [`app/README.md`](app/README.md)。

## 3. 樱花树简介语音

这是用于 GitHub Pages 的长期二维码页面。

文件说明：

- `index.html`：扫码打开的播放页面
- `sakura_intro.mp3`：樱花树简介语音

发布后，页面地址通常是：

```text
https://你的GitHub用户名.github.io/仓库名/
```

拿到这个地址后，再用它生成最终二维码。
