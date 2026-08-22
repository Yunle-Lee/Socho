/**
 * TTS 可插拔层：统一 speak / stop 接口。
 *
 * 当前实现：浏览器 speechSynthesis（'browser'）。
 *
 * ── 预留：edge-tts 实现位 ─────────────────────────────
 * 提供商配置存在 localStorage 键 `socho:tts-provider`：
 *   - 'browser'（默认，离线可用）
 *   - 'edge-tts'（微软 Edge 大声朗读语音，音质更自然；未实现）
 * 接入方法：
 *   1. edge-tts 的 WebSocket 直连（speech.platform.microsoft.com）
 *      在浏览器里受 CORS / 证书限制，建议起一个本地小代理
 *      （Node: `npm i edge-tts` 或 Python: `pip install edge-tts`），
 *      暴露 POST /tts { text, voice } → 返回 mp3 流；
 *   2. 在本文件新增 `async function edgeSpeak(text, opts)`：
 *      fetch 代理拿音频 Blob → new Audio(URL.createObjectURL(blob)).play()；
 *      当前播放的 Audio 存模块级变量，stopTTS() 时 pause + revoke。
 *   3. 在 speak() 里按 getTTSProvider() 分发即可，调用方无需改动。
 *   推荐中文音色：zh-CN-XiaoyiNeural（少女）、zh-CN-YunjianNeural（男声）。
 * ──────────────────────────────────────────────────────
 */

export type TTSProvider = 'browser' // | 'edge-tts' ← 预留

const KEY_PROVIDER = 'socho:tts-provider'

export function getTTSProvider(): TTSProvider {
  try {
    const v = localStorage.getItem(KEY_PROVIDER)
    return v === 'browser' ? 'browser' : 'browser'
  } catch {
    return 'browser'
  }
}

export const ttsSupported =
  typeof window !== 'undefined' && 'speechSynthesis' in window

/** 把 Markdown 语法 strip 成适合朗读的纯文本 */
export function markdownToSpeech(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, '。这里有一段代码，略过不读。')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s*/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '，')
    .replace(/^\s*\d+\.\s+/gm, '，')
    .replace(/^\s*>\s?/gm, '')
    .replace(/[*_~]/g, '')
    .replace(/\|/g, '，')
    .replace(/\n{2,}/g, '。')
    .replace(/\n/g, '，')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

export interface SpeakOptions {
  /** 结束/中断回调 */
  onEnd?: () => void
  /** 预留：按 Bot 选择不同音色（edge-tts 时代用得到） */
  botId?: string
}

/**
 * 朗读一段 Markdown 文本。同一时间只读一条：自动 cancel 上一条。
 */
export function speak(markdown: string, opts: SpeakOptions = {}): void {
  if (!ttsSupported) return
  window.speechSynthesis.cancel()

  const text = markdownToSpeech(markdown).slice(0, 1200) // 超长截断
  if (!text) {
    opts.onEnd?.()
    return
  }
  const utter = new SpeechSynthesisUtterance(text)
  utter.lang = 'zh-CN'
  utter.rate = 1.05
  const voices = window.speechSynthesis.getVoices()
  const zh =
    voices.find((v) => /zh[-_]CN/i.test(v.lang)) ?? voices.find((v) => /^zh/i.test(v.lang))
  if (zh) utter.voice = zh

  utter.onend = () => opts.onEnd?.()
  utter.onerror = () => opts.onEnd?.()
  window.speechSynthesis.speak(utter)
}

export function stopTTS(): void {
  if (!ttsSupported) return
  window.speechSynthesis.cancel()
}
