import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import {
  DoodleArrowUp,
  DoodleAvatar,
  DoodleClip,
  DoodleFolder,
  DoodleGlobe,
  DoodleMic,
  DoodleSpeaker,
} from '@/components/doodle/DoodleAvatar'
import Markdown from '@/components/Markdown'
import { AttachmentList, Lightbox } from '@/sections/AttachmentViews'
import { processFolder, processImages, processZip } from '@/lib/attachments'
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition'
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis'
import type { Attachment, Bot, ChatMessage } from '@/types'

export interface SendMeta {
  /** 本条消息是否包含语音输入 */
  voice?: boolean
}

interface Props {
  bot: Bot
  messages: ChatMessage[]
  /** 忙：请求 + 播放期间禁用发送 */
  thinking: boolean
  /** 「对方正在输入…」指示（分段连发段间也会短暂亮起） */
  typing?: boolean
  /** 深度思考中（reasoner 思维链阶段）：typing 气泡文案换成「深度思考中…🤔」 */
  deepThinking?: boolean
  webMode: boolean
  onToggleWeb: () => void
  onSend: (text: string, attachments: Attachment[], meta?: SendMeta) => void
}

export default function ChatPanel({ bot, messages, thinking, typing, deepThinking, webMode, onToggleWeb, onSend }: Props) {
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState<Attachment[]>([])
  const [attachMenuOpen, setAttachMenuOpen] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [attachError, setAttachError] = useState('')
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)
  const [interim, setInterim] = useState('')
  const [voiceError, setVoiceError] = useState('')

  const scrollRef = useRef<HTMLDivElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const folderInputRef = useRef<HTMLInputElement>(null)
  const zipInputRef = useRef<HTMLInputElement>(null)
  const voiceUsedRef = useRef(false)

  /* ---- 语音输入：final 落定追加到输入框，interim 浅色预览 ---- */
  const speech = useSpeechRecognition({
    onFinal: (text) => {
      voiceUsedRef.current = true
      setDraft((prev) => {
        const t = text.trim()
        if (!t) return prev
        if (!prev) return t
        return prev.endsWith(' ') || prev.endsWith('\n') ? prev + t : `${prev} ${t}`
      })
    },
    onInterim: setInterim,
    onError: (msg) => {
      setVoiceError(msg)
      setTimeout(() => setVoiceError(''), 3500)
    },
  })

  /* ---- AI 回复朗读 ---- */
  const tts = useSpeechSynthesis()

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, thinking, typing])

  // 新消息 / 切换 Bot 时停掉上一条朗读
  useEffect(() => {
    tts.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, bot.id])

  const submit = () => {
    const text = draft.trim()
    if ((!text && pending.length === 0) || thinking || processing) return
    if (speech.listening) speech.stop()
    onSend(text, pending, { voice: voiceUsedRef.current })
    voiceUsedRef.current = false
    setDraft('')
    setPending([])
    setInterim('')
    setAttachError('')
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }

  const handleFiles = async (kind: 'image' | 'folder' | 'zip', list: FileList | null) => {
    if (!list || list.length === 0) return
    const files = Array.from(list)
    setProcessing(true)
    setAttachError('')
    try {
      if (kind === 'image') {
        const { items, errors } = await processImages(files)
        setPending((prev) => [...prev, ...items])
        if (errors.length) setAttachError(errors.join('；'))
      } else if (kind === 'folder') {
        const pkg = await processFolder(files)
        setPending((prev) => [...prev, pkg])
      } else {
        const pkg = await processZip(files[0])
        setPending((prev) => [...prev, pkg])
      }
    } catch {
      setAttachError('附件解析失败，请换个文件试试')
    } finally {
      setProcessing(false)
      // 重置 input 以便重复选择同一文件
      ;[imageInputRef, folderInputRef, zipInputRef].forEach((r) => {
        if (r.current) r.current.value = ''
      })
    }
  }

  const pick = (kind: 'image' | 'folder' | 'zip') => {
    setAttachMenuOpen(false)
    const ref = kind === 'image' ? imageInputRef : kind === 'folder' ? folderInputRef : zipInputRef
    ref.current?.click()
  }

  return (
    <div className="relative flex h-full flex-col">
      {/* 消息列表 */}
      <div ref={scrollRef} className="chat-scroll flex-1 space-y-5 overflow-y-auto px-8 pb-4 pt-2">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <div className="font-hand text-4xl text-[#1a1a1a]/70">Hi~ 我是 {bot.name}</div>
            <div className="font-body max-w-md text-sm font-semibold text-[#1a1a1a]/50">
              {bot.intro}。随便聊点什么吧——支持 **Markdown**、图片、文件夹和压缩包附件，
              比如「什么是递归」「睡不着怎么办」这类问题本地题库里有速答哦 📚
            </div>
          </div>
        )}

        {messages.map((m) => (
          <MessageBubble
            key={m.id}
            msg={m}
            onImageClick={setLightboxUrl}
            ttsSupported={tts.supported}
            speaking={tts.speakingId === m.id}
            onSpeak={() => tts.speak(m.id, m.content)}
          />
        ))}

        {(typing || thinking) && (
          <div className="msg-pop flex items-end justify-start gap-2">
            <span className="doodle-circle flex h-9 w-9 shrink-0 items-center justify-center bg-white">
              <DoodleAvatar kind={bot.avatar} size={26} />
            </span>
            <div className="doodle rotate-1 bg-[#dbefff] px-5 py-3">
              <div className="flex items-center gap-2">
                <span className="font-hand text-lg">
                  {deepThinking ? '深度思考中…🤔' : '对方正在输入'}
                </span>
                <span className="flex gap-1">
                  <span className="think-dot block h-2 w-2 rounded-full bg-[#1a1a1a]" />
                  <span className="think-dot block h-2 w-2 rounded-full bg-[#1a1a1a]" />
                  <span className="think-dot block h-2 w-2 rounded-full bg-[#1a1a1a]" />
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 输入区 */}
      <div className="px-8 pb-6 pt-2">
        {/* 待发送附件预览条 */}
        {pending.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {pending.map((a) => (
              <span
                key={a.id}
                className="doodle-soft flex items-center gap-1.5 bg-white py-1 pl-2 pr-1"
              >
                {a.kind === 'image' && a.dataUrl ? (
                  <img src={a.dataUrl} alt={a.name} className="h-7 w-7 rounded object-cover" />
                ) : (
                  <DoodleFolder size={18} />
                )}
                <span className="font-body max-w-[140px] truncate text-xs font-extrabold">
                  {a.name}
                </span>
                {a.kind !== 'image' && (
                  <span className="font-body text-[10px] font-bold text-[#1a1a1a]/45">
                    {a.fileCount} 文件
                  </span>
                )}
                <button
                  type="button"
                  title="移除附件"
                  onClick={() => setPending((prev) => prev.filter((p) => p.id !== a.id))}
                  className="doodle-circle flex h-5 w-5 items-center justify-center bg-white text-[#1a1a1a]/60 hover:bg-[#ffe0e8] hover:text-[#1a1a1a]"
                >
                  <X className="h-3 w-3" strokeWidth={3} />
                </button>
              </span>
            ))}
          </div>
        )}
        {attachError && (
          <p className="font-body mb-1 text-xs font-bold text-[#c0392b]">{attachError}</p>
        )}

        {/* 语音聆听提示条 */}
        {speech.listening && (
          <div className="doodle-soft msg-pop mb-2 flex items-center gap-2 bg-[#ffe0e8] px-4 py-1.5">
            <span className="mic-live doodle-circle flex h-6 w-6 items-center justify-center text-white">
              <DoodleMic size={14} />
            </span>
            <span className="font-body text-sm font-extrabold">🎙 正在聆听…</span>
            {interim && (
              <span className="font-body truncate text-sm font-semibold text-[#1a1a1a]/45">
                {interim}
              </span>
            )}
            <span className="font-body ml-auto text-[11px] font-bold text-[#1a1a1a]/45">
              再点麦克风停止
            </span>
          </div>
        )}

        <div className="doodle-pill relative flex items-end gap-2 bg-white py-2 pl-2 pr-2">
          {/* 附件按钮 + 菜单 */}
          <button
            type="button"
            title="添加附件"
            onClick={() => setAttachMenuOpen((v) => !v)}
            className={`doodle-circle mb-0.5 ml-1 flex h-10 w-10 shrink-0 items-center justify-center transition-colors ${
              attachMenuOpen ? 'bg-[#ffe0e8] text-[#1a1a1a]' : 'bg-white text-[#1a1a1a]/60'
            }`}
          >
            <DoodleClip size={22} />
          </button>
          {attachMenuOpen && (
            <div className="doodle-soft msg-pop absolute -top-32 left-2 z-40 w-40 bg-[#fdfcf8] p-2">
              {(
                [
                  ['image', '🖼 上传图片'],
                  ['folder', '📁 上传文件夹'],
                  ['zip', '🗜 上传压缩包'],
                ] as const
              ).map(([kind, label]) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => pick(kind)}
                  className="font-body block w-full rounded-xl px-3 py-2 text-left text-sm font-extrabold hover:bg-[#fff3c4]"
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {/* 语音输入按钮 */}
          <button
            type="button"
            onClick={speech.toggle}
            disabled={!speech.supported}
            title={
              speech.supported
                ? speech.listening
                  ? '停止语音输入'
                  : '语音输入（中文）'
                : '当前浏览器不支持语音输入，请用 Chrome/Edge'
            }
            className={`doodle-circle mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center transition-colors ${
              !speech.supported
                ? 'cursor-not-allowed bg-[#e9e7e0] text-[#1a1a1a]/30'
                : speech.listening
                  ? 'mic-live'
                  : 'bg-white text-[#1a1a1a]/60 hover:text-[#1a1a1a]'
            }`}
          >
            <DoodleMic size={22} />
          </button>

          {/* 隐藏的文件输入 */}
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleFiles('image', e.target.files)}
          />
          <input
            ref={folderInputRef}
            type="file"
            multiple
            className="hidden"
            {...({ webkitdirectory: '' } as Record<string, string>)}
            onChange={(e) => handleFiles('folder', e.target.files)}
          />
          <input
            ref={zipInputRef}
            type="file"
            accept=".zip"
            className="hidden"
            onChange={(e) => handleFiles('zip', e.target.files)}
          />

          {/* 联网开关 */}
          <button
            type="button"
            onClick={onToggleWeb}
            title={webMode ? '关闭联网检索' : '开启联网检索'}
            className={`doodle-circle mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center transition-colors ${
              webMode ? 'bg-[#dbefff] text-[#1a1a1a]' : 'bg-white text-[#1a1a1a]/40'
            }`}
          >
            <DoodleGlobe size={22} />
          </button>

          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder={
              processing
                ? '正在解析附件…'
                : webMode
                  ? '联网模式已开启，问点什么吧…'
                  : '和 Socho 聊聊…（回车发送，Shift+回车换行，支持 **Markdown**）'
            }
            className="font-body max-h-28 min-h-[40px] flex-1 resize-none bg-transparent py-2 text-[15px] font-semibold outline-none placeholder:text-[#1a1a1a]/35"
          />
          <button
            type="button"
            onClick={submit}
            disabled={(!draft.trim() && pending.length === 0) || thinking || processing}
            title="发送"
            className="doodle-circle wiggle flex h-11 w-11 shrink-0 items-center justify-center bg-[#fff3c4] text-[#1a1a1a] disabled:opacity-40"
          >
            <DoodleArrowUp size={20} />
          </button>
        </div>
        {webMode && (
          <div className="font-body mt-2 text-center text-xs font-bold text-[#1a1a1a]/50">
            🌐 联网模式：发送时将附带检索增强（演示）
          </div>
        )}
      </div>

      {lightboxUrl && <Lightbox url={lightboxUrl} onClose={() => setLightboxUrl(null)} />}

      {/* 语音错误提示 toast */}
      {voiceError && (
        <div className="toast-in doodle fixed left-1/2 top-5 z-[60] -translate-x-1/2 bg-[#fdfcf8] px-5 py-2.5">
          <span className="font-body text-sm font-extrabold">🎙 {voiceError}</span>
        </div>
      )}
    </div>
  )
}

function MessageBubble({
  msg,
  onImageClick,
  ttsSupported,
  speaking,
  onSpeak,
}: {
  msg: ChatMessage
  onImageClick: (url: string) => void
  ttsSupported?: boolean
  speaking?: boolean
  onSpeak?: () => void
}) {
  const isUser = msg.role === 'user'
  const hasImages = msg.attachments?.some((a) => a.kind === 'image') ?? false

  return (
    <div className={`msg-pop flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className="max-w-[78%]">
        <div
          className={`relative ${
            isUser
              ? 'doodle -rotate-1 bg-[#fff3c4]'
              : msg.fromBank
                ? 'doodle rotate-1 bg-[#ffe0e8]'
                : 'doodle rotate-1 bg-[#dbefff]'
          } px-5 py-3`}
        >
          {/* AI 气泡朗读按钮 */}
          {!isUser && ttsSupported && msg.content && (
            <button
              type="button"
              onClick={onSpeak}
              title={speaking ? '停止朗读' : '朗读这条回复'}
              className={`doodle-circle absolute -right-2.5 -top-2.5 flex h-7 w-7 items-center justify-center bg-white text-[#1a1a1a]/60 hover:text-[#1a1a1a] ${
                speaking ? 'speaker-live bg-[#dbefff] text-[#1a1a1a]' : ''
              }`}
            >
              <DoodleSpeaker size={15} active={speaking} />
            </button>
          )}
          {isUser && msg.webMode && (
            <div className="font-body mb-1 text-[11px] font-extrabold tracking-wide text-[#1a1a1a]/50">
              [联网模式]
            </div>
          )}
          {msg.fromBank && (
            <div className="font-body mb-1 inline-block rounded-full border-2 border-[#1a1a1a] bg-white px-2 py-0.5 text-[11px] font-extrabold">
              📚 题库速答
            </div>
          )}
          {msg.reasoned && (
            <div className="font-body mb-1 ml-1 inline-block -rotate-2 rounded-full border-2 border-[#1a1a1a] bg-[#d6c4f5] px-2 py-0.5 text-[11px] font-extrabold">
              💭 深度思考
            </div>
          )}
          {msg.content && <Markdown text={msg.content} />}
          {msg.attachments && msg.attachments.length > 0 && (
            <div className={msg.content ? 'mt-2' : ''}>
              <AttachmentList attachments={msg.attachments} onImageClick={onImageClick} />
            </div>
          )}
          {msg.demo && (
            <div className="font-body mt-2 border-t-2 border-dashed border-[#1a1a1a]/30 pt-1.5 text-[11px] font-bold text-[#1a1a1a]/55">
              ✏️ 当前为本地演示模式，请在设置中配置 DeepSeek API Key
            </div>
          )}
        </div>

        {isUser && hasImages && (
          <div className="font-body mt-1 pr-2 text-right text-[11px] font-bold text-[#1a1a1a]/45">
            🙈 Socho 暂时还看不到图片内容哦
          </div>
        )}
        {msg.fromBank && (
          <div className="font-body mt-1 pl-2 text-[11px] font-bold text-[#1a1a1a]/45">
            答案来自本地题库，未调用 API
          </div>
        )}

        {msg.sources && msg.sources.length > 0 && (
          <div className="doodle-soft mt-2 rotate-1 bg-white px-4 py-2.5">
            <div className="font-hand flex items-center gap-2 text-lg leading-none">
              🔎 参考来源
              {msg.sourcesDemo && (
                <span className="font-body rounded-full border-2 border-[#1a1a1a] bg-[#fff3c4] px-1.5 py-0.5 text-[10px] font-extrabold">
                  演示数据
                </span>
              )}
            </div>
            <ul className="mt-1.5 space-y-1">
              {msg.sources.map((s) => (
                <li key={s.url + s.title} className="font-body text-xs">
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-extrabold underline decoration-wavy underline-offset-2 hover:bg-[#fff3c4]"
                  >
                    {s.title}
                  </a>
                  <span className="text-[#1a1a1a]/55"> — {s.snippet}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
