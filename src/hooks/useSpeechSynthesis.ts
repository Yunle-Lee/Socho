import { useCallback, useEffect, useState } from 'react'
import { speak as ttsSpeak, stopTTS, ttsSupported } from '@/lib/tts'

/**
 * AI 回复朗读（React 包装层，底层走可插拔的 lib/tts.ts）。
 * 同一时间只读一条；新消息/切换 Bot 时调用 stop()。
 */
export function useSpeechSynthesis() {
  const [speakingId, setSpeakingId] = useState<string | null>(null)

  const stop = useCallback(() => {
    stopTTS()
    setSpeakingId(null)
  }, [])

  const speak = useCallback(
    (id: string, markdown: string) => {
      if (!ttsSupported) return
      if (speakingId === id) {
        stop()
        return
      }
      setSpeakingId(id)
      ttsSpeak(markdown, {
        botId: id,
        onEnd: () => setSpeakingId((cur) => (cur === id ? null : cur)),
      })
    },
    [speakingId, stop],
  )

  useEffect(() => {
    return () => stopTTS()
  }, [])

  return { supported: ttsSupported, speakingId, speak, stop }
}

export { markdownToSpeech } from '@/lib/tts'
