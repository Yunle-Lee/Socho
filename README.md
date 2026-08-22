# 🍬 Socho

> 一个手绘卡通风格的 AI 聊天伙伴——有 3D 小动物、勋章墙、属于你的"今日丝绸之路"。

<img width="2557" height="1390" alt="image" src="https://github.com/user-attachments/assets/53284098-37fd-41d9-b39d-b2b473ae0d12" />


## ✨ 这是什么

Socho 是一个本地优先的 AI 对话应用。涂鸦手账风的界面里住着一群 3D 小动物（每个 Bot 一只），你可以和不同性格的 Bot 聊天、传资料、用语音对话；你的每一次使用都会推进商队在"今日丝路"上前进、解锁勋章和奖励，一天结束后生成一张可以扫码分享的历程卡。

## 🎯 功能一览

| 模块 | 说明 |
|---|---|
| 💬 聊天 | DeepSeek 接入（SSE 流式 + 分段连发 + 打字机），未配置 Key 自动回退本地演示模式 |
| 💭 深度思考 | 可切换 `deepseek-reasoner` 推理模型 |
| 🤖 自定义 Bot | 内置 4 个性格迥异的 Bot，可自建（名字/涂鸦头像/system prompt），localStorage 持久化 |
| 🐾 3D 动物群 | Three.js 低多边形小动物，一 Bot 一只；鼠标跟随、点击弹跳、说话时张嘴、解锁庆祝欢呼、里程皮肤换装 |
| 🏅 勋章墙 | 16 枚手绘勋章 × 4 稀有度（普通/稀有/史诗/传说），NEW 角标、光泽扫过动效 |
| 🐫 今日丝路 | 非传统丝绸之路——由你当天的真实行为（聊天/勋章/待办/上传/语音…）画出的专属路线 |
| 📜 打开记录 | 每次解锁自动生成带时间戳的记录，按天时间线回看 |
| ✅ TodoList | 手绘便签墙，完成勾选弹跳动画，联动勋章与历程 |
| 📎 附件 | 图片（自动压缩 + Lightbox）、文件夹、zip 前端解析，文本内容注入 AI 上下文 |
| 🌐 联网检索 | 可插拔搜索层，支持 Tavily / 博查 Bocha |
| 📚 本地题库 | 18 条内置问答可可视化管理，命中秒回不耗 API |
| 🎙 语音 | Web Speech API 语音输入（中文）+ 回复朗读（TTS 可插拔层，预留 edge-tts） |
| 🧠 个性化记忆 | AI 可读取你的勋章/历程/待办等本地档案回答问题（可在设置中关闭） |
| 📮 分享 | 生成手绘风"今日历程"分享卡 + 二维码，可导出 PNG |
| 🖥 桌面版 | Electron 打包，免安装单文件 exe |
<img width="658" height="629" alt="484f1bbdf95926d3758e49589b30dcc5" src="https://github.com/user-attachments/assets/e9711310-b621-4a57-8b06-05c251a64349" />

<img width="1192" height="1195" alt="image" src="https://github.com/user-attachments/assets/12de0ae7-bffb-44e2-9bb1-dd16168a9a9c" />

<img width="1918" height="1372" alt="image" src="https://github.com/user-attachments/assets/5191cdf4-585a-4d4c-8383-416fd388bf5e" />


## 🚀 快速开始

```bash
npm install
npm run dev        # 默认 http://localhost:3000
```

打开右上角 ⚙️ 设置填入 [DeepSeek API Key](https://platform.deepseek.com/) 即可开始真实对话；不填也能体验完整的本地演示模式。

可选：设置中选择搜索提供商（[Tavily](https://tavily.com) / [博查](https://bochaai.com)）并填入 Key 开启联网检索。

## 📦 打包

```bash
npm run build       # 网页版 → dist/
npm run dist:win    # Windows 桌面版 → release/Socho x.x.x.exe（免安装）
```

详见 [PACKAGING.md](PACKAGING.md)。桌面版数据存 `%APPDATA%\socho\`，与浏览器版互不影响。

## 🛠 技术栈

React 19 · TypeScript · Vite · Tailwind CSS · shadcn/ui · Three.js · Electron

## 📁 项目结构

```
src/
├── sections/     # 聊天面板 / Bot 栏 / 3D 场景 / 勋章墙 / 今日丝路 / 分享卡…
├── lib/          # deepseek / 成就引擎 / 记忆档案 / 题库匹配 / 搜索 / TTS…
├── data/         # Bot 人设 / 题库
├── hooks/        # 语音识别 / 朗读
└── components/   # Markdown 渲染 / 涂鸦 SVG / shadcn ui
electron/         # 桌面版主进程（app:// 自定义协议加载）
scripts/          # Windows 打包脚本
```

## 🔒 隐私

所有数据（对话、勋章、历程、待办、API Key）只存在本机浏览器 localStorage / Electron userData，不上传任何服务器。开启「个性化记忆」后，本地档案会随对话发送给 DeepSeek 用于个性化回答，可随时在设置中关闭。

## 📄 License

MIT
