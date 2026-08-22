import type { ApiMessage, Bot, SearchSource } from '@/types'
import { buildDemoMemoryReply } from '@/lib/memoryContext'

const API_URL = 'https://api.deepseek.com/chat/completions'
const MODEL = 'deepseek-chat'

export interface AIReply {
  text: string
  /** true 表示本次为本地演示回复（未配置 Key 或请求失败） */
  demo: boolean
  /** true 表示本次由 deepseek-reasoner（深度思考）生成 */
  reasoned?: boolean
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** 档案问答触发词：用户问自己的勋章/历程/待办/统计等 */
const MEMORY_QUESTION_RE = /勋章|历程|丝路|待办|todo|统计|我今天|我是谁|我的资料|我的名片|我的成就|头像|签名/i

function isMemoryQuestion(text: string): boolean {
  return MEMORY_QUESTION_RE.test(text)
}

/**
 * SSE 流式请求 DeepSeek（stream: true，逐行解析 data:）。
 * 未配置 API Key 或请求失败时，回退本地演示回复（快速返回全文，
 * 逐字吐字由 UI 层的打字机播放负责，同样是 setTimeout 模拟）。
 *
 * temperature 1.1 + max_tokens ~300：逼着模型说短话、像真人。
 */
export async function streamAIReply(params: {
  apiKey: string
  bot: Bot
  /** 全部 Bot（演示模式档案问答需要计算各 Bot 聊天统计） */
  bots?: Bot[]
  history: ApiMessage[]
  webMode: boolean
  /** 联网检索到的真实参考资料（演示来源不传入） */
  references?: SearchSource[]
  /** 用户本地档案（勋章/历程/待办/统计等），作为独立 system 消息注入 */
  memoryNote?: string
  /** 深度思考模式：改用 deepseek-reasoner（思维链字段 reasoning_content 不进正文） */
  reasoner?: boolean
  /** reasoner 思维链开始的回调（UI 显示「深度思考中…🤔」） */
  onReasoning?: () => void
  /** 流式回调（真实 API 模式）：chunk 增量、full 累计 */
  onToken?: (chunk: string, full: string) => void
}): Promise<AIReply> {
  const { apiKey, bot, bots, history, webMode, references, memoryNote, reasoner, onReasoning, onToken } = params

  // 演示模式（含请求失败回退）的档案问答分支
  const demoReply = (): string => {
    const lastUser = [...history].reverse().find((m) => m.role === 'user')?.content ?? ''
    if (memoryNote && isMemoryQuestion(lastUser)) {
      return buildDemoMemoryReply(bot, bots ?? [bot])
    }
    return mockReply(bot, history, webMode)
  }

  if (!apiKey.trim()) {
    // 演示模式：略作停顿后返回全文，由播放层逐字吐出
    await sleep(300 + Math.random() * 300)
    return { text: demoReply(), demo: true }
  }

  try {
    const messages: ApiMessage[] = [
      { role: 'system', content: buildSystemPrompt(bot) },
    ]
    // 用户本地档案：独立 system 消息，紧跟人设之后
    if (memoryNote) messages.push({ role: 'system', content: memoryNote })
    if (references && references.length > 0) {
      const digest = references
        .map((s, i) => `${i + 1}. 《${s.title}》 ${s.snippet}（${s.url}）`)
        .join('\n')
      messages.push({
        role: 'system',
        content: `以下是针对用户最新问题联网检索到的参考资料，回答时自然参考即可，不要罗列：\n${digest}`,
      })
    }
    messages.push(...history.slice(-12))

    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify({
        // 深度思考模式用 reasoner（思维链更长，max_tokens 给足；temperature 由模型忽略）
        model: reasoner ? 'deepseek-reasoner' : MODEL,
        messages,
        stream: true,
        temperature: 1.1,
        max_tokens: reasoner ? 2048 : 300,
      }),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    if (!res.body) throw new Error('no body')

    // SSE 逐行解析（reasoner 会先推 reasoning_content 思维链，再推 content 正文）
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buf = ''
    let full = ''
    let reasoned = false
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      buf += decoder.decode(value, { stream: true })
      const lines = buf.split('\n')
      buf = lines.pop() ?? ''
      for (const line of lines) {
        const l = line.trim()
        if (!l.startsWith('data:')) continue
        const data = l.slice(5).trim()
        if (data === '[DONE]') continue
        try {
          const json = JSON.parse(data) as {
            choices?: Array<{ delta?: { content?: string; reasoning_content?: string } }>
          }
          const delta = json.choices?.[0]?.delta
          if (delta?.reasoning_content && !reasoned) {
            reasoned = true
            onReasoning?.() // 思维链开始：UI 切到「深度思考中…🤔」
          }
          const content = delta?.content ?? ''
          if (content) {
            full += content
            onToken?.(content, full)
          }
        } catch {
          /* 半行 JSON 等下一帧 */
        }
      }
    }
    if (!full.trim()) throw new Error('empty response')
    return { text: full.trim(), demo: false, reasoned }
  } catch (err) {
    console.warn('[Socho] DeepSeek 请求失败，回退演示模式：', err)
    await sleep(200)
    return { text: demoReply(), demo: true }
  }
}

/** 人设 + 语气种子 */
function buildSystemPrompt(bot: Bot): string {
  let prompt = bot.systemPrompt
  const seeds = (bot.phrases ?? []).sort(() => Math.random() - 0.5).slice(0, 3)
  if (seeds.length > 0) {
    prompt += `\n\n【语气种子】你可以偶尔用这类语气说话（别照搬原句）：${seeds.join(' / ')}`
  }
  return prompt
}

/**
 * 把回复拆成 1-3 段（分段连发用）：
 * 优先按空行拆；单段太长则按句子拆；超过 3 段则合并尾部。
 */
export function splitReply(text: string, maxSeg = 3): string[] {
  const paras = text
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean)

  if (paras.length > 1) {
    if (paras.length <= maxSeg) return paras
    return [...paras.slice(0, maxSeg - 1), paras.slice(maxSeg - 1).join('\n\n')]
  }

  const t = paras[0] ?? ''
  if (t.length < 90) return [t]

  const sentences = t.match(/[^。！？!?\n]+[。！？!?]?\s*/g)?.filter(Boolean) ?? [t]
  if (sentences.length <= 1) return [t]

  const parts = Math.min(maxSeg, Math.max(1, Math.round(t.length / 80)))
  const target = Math.ceil(t.length / parts)
  const out: string[] = []
  let cur = ''
  for (const s of sentences) {
    cur += s
    if (cur.length >= target && out.length < parts - 1) {
      out.push(cur.trim())
      cur = ''
    }
  }
  if (cur.trim()) out.push(cur.trim())
  return out.length > 0 ? out : [t]
}

/* ---------------- 本地模拟回复 ---------------- */

const GENERIC_REPLIES = [
  '嗯……让我想想 🤔 这事儿你先抓住最关键的那一点，别贪多',
  '收到！我的看法是：先做个最小版本试试水，边做边调整最靠谱',
  '好问题！简单说就是别背结论，理解底层逻辑，卡壳的地方就是要补的功课',
]

const PERSONA_REPLIES: Record<string, string[]> = {
  'socho-helper': [
    '来了来了～这事拆三步：①想清楚要啥 ②列俩方案 ③挑一个先冲。要我帮你细化哪步？',
    '小问题！先把你已经知道的告诉我，我帮你把剩下的拼图补上 🧩',
  ],
  'study-monitor': [
    '先花 10 分钟把知识框架捋一遍，再针对薄弱点练，睡前快速回忆一遍。坚持一周你会回来谢我 📚',
    '这个要考的！记住核心就四个字：理解 + 复述。合上书给我讲一遍试试？',
  ],
  brainstormer: [
    '哇这个好玩！反着想：假如结论完全相反，世界会怎样？再夸张点：没任何限制的话你想怎么搞？答案就藏在这些离谱里 😜',
    '脑洞三连：①交给 5 岁小孩会怎么办 ②预算翻 100 倍呢 ③必须 1 小时搞定呢？',
  ],
  'close-friend': [
    '听你说这些，感觉你挺在意的。没关系慢慢来，我在呢 🤗 想多说一点吗？',
    '先抱抱你。有这种感觉很正常，不代表你不够好。深呼吸三次，告诉我此刻最想被理解的是啥？',
  ],
}

function mockReply(bot: Bot, history: ApiMessage[], webMode: boolean): string {
  const lastUser = [...history].reverse().find((m) => m.role === 'user')?.content ?? ''
  const pool = PERSONA_REPLIES[bot.id] ?? GENERIC_REPLIES
  const quote = lastUser.trim().slice(0, 10)
  const base = pool[Math.floor(Math.random() * pool.length)]
  const prefix = quote ? `「${quote}${lastUser.trim().length > 10 ? '…' : ''}」这个呀，` : ''
  const webTag = webMode ? '\n\n（🌐 联网模式：以上是结合示例检索的演示回答）' : ''
  return `${prefix}${base}${webTag}`
}
