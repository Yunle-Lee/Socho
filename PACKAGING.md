# Socho 打包说明

## 产物

| 产物 | 位置 | 说明 |
|---|---|---|
| 网页版 | `dist/` | `npm run build` 生成，静态站点（含 `bg-candy.png` 背景图），部署到任意静态服务器即可 |
| Windows 便携版 | `release/Socho 1.0.0.exe` | 单文件免安装，双击即用 |

## 重新构建

```bash
# 网页版
npm run build          # 输出 dist/

# Windows 桌面版（Electron portable，会先自动跑 npm run build）
npm run dist:win       # 输出 release/Socho <版本>.exe
```

打包环境说明：

- 首次安装依赖时 Electron 二进制（~100MB）默认从 GitHub 下载；国内网络建议镜像：
  `ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/`（`scripts/dist-win.cjs` 已内置该镜像默认值）
- `dist:win` 先把 electron-builder 的输出放在系统临时目录（`%TEMP%\socho-release`），
  打包完成后只把最终 exe 拷回 `release/`——因为工作区的文件监视/杀软实时扫描会
  锁住正在解压的 Electron 目录导致 EPERM，绕开即可
- 图标未自定义，使用 Electron 默认图标；后续要换图标，放一张 256×256 PNG 到
  `build/icon.png` 即可被 electron-builder 自动识别

## 桌面版实现

- 入口 `electron/main.cjs`（CommonJS）：1280×800 窗口、`file://` 加载 `dist/index.html`、
  隐藏菜单栏、背景色 `#fdfcf8`
- `vite.config.ts` 的 `base: './'` 保证 file:// 协议下资源相对路径可加载（不影响 dev）

## 数据存储位置

两套数据互不相通：

- **网页版（浏览器）**：存在浏览器的 localStorage（按域名隔离），清除浏览器数据即删除
- **桌面版（Electron）**：存在 Electron userData 目录
  `%APPDATA%\socho\`（localStorage 由 Chromium 自动持久化到该目录），
  卸载/删除该目录即清空；便携版 exe 本身不写入数据

键名均为 `socho:*`（profile / todos / achievements / journey-日期 / skins / 各开关等）。
