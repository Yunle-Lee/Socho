/**
 * Socho Electron 主进程（CommonJS，避免与 ESM 构建冲突）。
 * 通过自定义 app:// 协议加载 dist/（file:// 下 ES module 会被 CORS 拦截导致白屏），
 * localStorage 由 Electron userData 自动持久化。
 */
const { app, BrowserWindow, protocol, net } = require('electron')
const path = require('path')
const { pathToFileURL } = require('url')

const DIST_DIR = path.join(__dirname, '../dist')

// 必须在 app ready 之前注册特权 scheme
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
  },
])

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'Socho',
    backgroundColor: '#fdfcf8',
    autoHideMenuBar: true,
    webPreferences: {
      // 纯静态页面，不开 node 集成，安全默认
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  // 调试：SOCHO_DEBUG=1 时打印渲染结果，验证不再白屏
  if (process.env.SOCHO_DEBUG) {
    win.webContents.on('did-finish-load', async () => {
      try {
        const size = await win.webContents.executeJavaScript(
          'document.getElementById("root") ? document.getElementById("root").innerHTML.length : -1'
        )
        console.log('[SOCHO_DEBUG] root innerHTML length =', size)
      } catch (e) {
        console.log('[SOCHO_DEBUG] check failed:', e.message)
      }
    })
  }

  win.loadURL('app://socho/')
}

app.whenReady().then(() => {
  // app://socho/* → dist/* 静态文件；文件不存在时回退 index.html（SPA 路由）
  protocol.handle('app', (req) => {
    const url = new URL(req.url)
    let p = decodeURIComponent(url.pathname)
    if (!p || p === '/') p = '/index.html'
    const fs = require('fs')
    let file = path.join(DIST_DIR, p)
    if (!fs.existsSync(file)) file = path.join(DIST_DIR, 'index.html')
    return net.fetch(pathToFileURL(file).toString())
  })

  createWindow()

  app.on('activate', () => {
    // macOS 习惯：点 dock 图标且无窗口时重建
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  // Windows/Linux：全部窗口关闭即退出
  if (process.platform !== 'darwin') app.quit()
})
