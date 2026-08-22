import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Web Speech API 语音识别（zh-CN，免 Key）。
 * continuous + interimResults：final 结果通过 onFinal 落定，interim 通过 onInterim 预览。
 * 手动停止（再点一次）或 onend 自动结束；组件卸载时 abort 防泄漏。
 */

export interface SpeechCallbacks {
  /** 一段识别落定（可追加到输入框） */
  onFinal: (text: string) => void
  /** 临时识别结果（浅色预览） */
  onInterim: (text: string) => void
  /** 错误（无权限 / 无设备等），给出手绘 toast 文案 */
  onError: (message: string) => void
}

export function useSpeechRecognition(callbacks: SpeechCallbacks) {
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const cbRef = useRef(callbacks)
  cbRef.current = callbacks

  const supported =
    typeof window !== 'undefined' &&
    (!!window.SpeechRecognition || !!window.webkitSpeechRecognition)

  const stop = useCallback(() => {
    recognitionRef.current?.stop()
    setListening(false)
  }, [])

  const start = useCallback(() => {
    if (!supported || recognitionRef.current) {
      if (recognitionRef.current) return // 已在听
    }
    const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!Ctor) return

    const rec = new Ctor()
    rec.lang = 'zh-CN'
    rec.continuous = true
    rec.interimResults = true

    rec.onresult = (e) => {
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i]
        const text = result[0]?.transcript ?? ''
        if (result.isFinal) cbRef.current.onFinal(text)
        else interim += text
      }
      if (interim) cbRef.current.onInterim(interim)
    }

    rec.onerror = (e) => {
      const map: Record<string, string> = {
        'not-allowed': '麦克风权限被拒绝啦，去浏览器设置里放行一下吧',
        'service-not-allowed': '浏览器不允许使用语音识别服务',
        'no-speech': '没听清～靠近麦克风再说一次试试',
        'audio-capture': '找不到麦克风设备',
        network: '语音识别需要联网（浏览器内置服务）',
      }
      cbRef.current.onError(map[e.error ?? ''] ?? `语音识别出错了：${e.error ?? '未知原因'}`)
    }

    rec.onend = () => {
      recognitionRef.current = null
      setListening(false)
      cbRef.current.onInterim('')
    }

    recognitionRef.current = rec
    try {
      rec.start()
      setListening(true)
    } catch {
      recognitionRef.current = null
      cbRef.current.onError('语音识别启动失败')
    }
  }, [supported])

  const toggle = useCallback(() => {
    if (listening) stop()
    else start()
  }, [listening, start, stop])

  // 卸载时 abort，避免泄漏
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort()
      recognitionRef.current = null
    }
  }, [])

  return { supported, listening, start, stop, toggle }
}
