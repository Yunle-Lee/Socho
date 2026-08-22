/**
 * Windows 打包脚本：构建网页版 → electron-builder 出 portable exe → 拷回 release/。
 *
 * 为什么输出先到系统临时目录再拷回：
 * 工作区有文件监视器/杀软实时扫描，electron-builder 在监视目录内
 * rename 235MB 的 Electron 解压目录会 EPERM。在临时目录打包、只把
 * 最终 exe 拷回工作区即可绕开。
 */
const { execSync } = require('child_process')
const os = require('os')
const path = require('path')
const fs = require('fs')

const out = path.join(os.tmpdir(), 'socho-release')

console.log('== 1/3 构建网页版 dist/')
execSync('npm run build', { stdio: 'inherit' })

console.log('== 2/3 electron-builder 打包（输出到临时目录）')
execSync(`npx electron-builder --win portable -c.directories.output="${out}"`, {
  stdio: 'inherit',
  env: {
    ...process.env,
    // 国内网络下 Electron / builder 二进制走 npmmirror
    ELECTRON_MIRROR: process.env.ELECTRON_MIRROR ?? 'https://npmmirror.com/mirrors/electron/',
    ELECTRON_BUILDER_BINARIES_MIRROR:
      process.env.ELECTRON_BUILDER_BINARIES_MIRROR ??
      'https://npmmirror.com/mirrors/electron-builder-binaries/',
  },
})

console.log('== 3/3 拷贝产物到 release/')
fs.mkdirSync('release', { recursive: true })
let copied = 0
for (const f of fs.readdirSync(out)) {
  if (f.endsWith('.exe')) {
    fs.copyFileSync(path.join(out, f), path.join('release', f))
    console.log(`  → release/${f}`)
    copied++
  }
}
if (copied === 0) {
  console.error('未在临时输出目录找到 exe，请检查上面的构建日志')
  process.exit(1)
}
console.log('完成 ✅')
