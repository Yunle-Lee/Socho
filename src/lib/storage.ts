import type { Bot, ChatMessage, ChatSession, Profile, SearchProvider, TodoItem } from '@/types'
import type { QAItem } from '@/data/questionBank'

const KEY_BOTS = 'socho:bots'
const KEY_API_KEY = 'socho:deepseek-api-key'
const KEY_CONVS = 'socho:conversations' // 旧版「每 Bot 单会话」，迁移后删除
const KEY_SESSIONS = 'socho:sessions'
const KEY_SEARCH_PROVIDER = 'socho:search-provider'
const KEY_SEARCH_KEY = 'socho:search-api-key'
const KEY_CUSTOM_QA = 'socho:question-bank-custom'
const KEY_PROFILE = 'socho:profile'
const KEY_TODOS = 'socho:todos'

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage full / private mode — ignore */
  }
}

/** 自定义 Bot 列表（不含内置 Bot） */
export function loadCustomBots(): Bot[] {
  return read<Bot[]>(KEY_BOTS, [])
}
export function saveCustomBots(bots: Bot[]) {
  write(KEY_BOTS, bots)
}

export function loadApiKey(): string {
  try {
    return localStorage.getItem(KEY_API_KEY) ?? ''
  } catch {
    return ''
  }
}
export function saveApiKey(key: string) {
  try {
    if (key) localStorage.setItem(KEY_API_KEY, key)
    else localStorage.removeItem(KEY_API_KEY)
  } catch {
    /* ignore */
  }
}

/** 搜索提供商与 Search API Key */
export function loadSearchProvider(): SearchProvider {
  try {
    const v = localStorage.getItem(KEY_SEARCH_PROVIDER)
    return v === 'tavily' || v === 'bocha' ? v : 'none'
  } catch {
    return 'none'
  }
}
export function saveSearchProvider(p: SearchProvider) {
  try {
    localStorage.setItem(KEY_SEARCH_PROVIDER, p)
  } catch {
    /* ignore */
  }
}
export function loadSearchKey(): string {
  try {
    return localStorage.getItem(KEY_SEARCH_KEY) ?? ''
  } catch {
    return ''
  }
}
export function saveSearchKey(key: string) {
  try {
    if (key) localStorage.setItem(KEY_SEARCH_KEY, key)
    else localStorage.removeItem(KEY_SEARCH_KEY)
  } catch {
    /* ignore */
  }
}

/**
 * 多会话列表。
 * 首次运行时自动把旧版「每 Bot 单会话」数据（socho:conversations）
 * 迁移为每个 Bot 一条「历史会话」，迁移完成后删除旧键。
 */
export function loadSessions(): ChatSession[] {
  const existing = read<ChatSession[] | null>(KEY_SESSIONS, null)
  if (existing) return existing

  const legacy = read<Record<string, ChatMessage[]>>(KEY_CONVS, {})
  const migrated: ChatSession[] = []
  for (const [botId, msgs] of Object.entries(legacy)) {
    if (!Array.isArray(msgs) || msgs.length === 0) continue
    const firstUser = msgs.find((m) => m.role === 'user')
    migrated.push({
      id: `s-legacy-${botId}`,
      botId,
      title: firstUser ? firstUser.content.slice(0, 16) : '历史会话',
      messages: msgs,
      createdAt: msgs[0]?.createdAt ?? Date.now(),
      updatedAt: msgs[msgs.length - 1]?.createdAt ?? Date.now(),
    })
  }
  if (migrated.length > 0) {
    write(KEY_SESSIONS, migrated)
    try {
      localStorage.removeItem(KEY_CONVS)
    } catch {
      /* ignore */
    }
  }
  return migrated
}
export function saveSessions(sessions: ChatSession[]) {
  try {
    localStorage.setItem(KEY_SESSIONS, JSON.stringify(sessions))
  } catch {
    // 配额兜底：剥离图片 dataUrl（内存中仍保留，刷新后显示「图片已失效」）再试一次
    try {
      const stripped = sessions.map((s) => ({
        ...s,
        messages: s.messages.map((m) =>
          m.attachments?.some((a) => a.kind === 'image' && a.dataUrl)
            ? {
                ...m,
                attachments: m.attachments.map((a) =>
                  a.kind === 'image' ? { ...a, dataUrl: undefined } : a,
                ),
              }
            : m,
        ),
      }))
      localStorage.setItem(KEY_SESSIONS, JSON.stringify(stripped))
      console.warn('[Socho] localStorage 配额不足，已剥离图片数据后保存（内存中的图片本次会话仍可见）')
    } catch {
      console.warn('[Socho] localStorage 写入失败，本次改动仅保留在内存中，刷新后可能丢失')
    }
  }
}

/** 用户自建的题库条目 */
export function loadCustomQA(): QAItem[] {
  return read<QAItem[]>(KEY_CUSTOM_QA, [])
}
export function saveCustomQA(items: QAItem[]) {
  write(KEY_CUSTOM_QA, items)
}

/** 本地个人账号 */
export function loadProfile(): Profile | null {
  return read<Profile | null>(KEY_PROFILE, null)
}
export function saveProfile(p: Profile) {
  write(KEY_PROFILE, p)
}

/** 待办列表 */
export function loadTodos(): TodoItem[] {
  return read<TodoItem[]>(KEY_TODOS, [])
}
export function saveTodos(todos: TodoItem[]) {
  write(KEY_TODOS, todos)
}

/* ---------------- 页面背景 ---------------- */

export type BgMode = 'candy' | 'paper'
const KEY_BG = 'socho:bg'

/** 页面背景：糖果乐园（默认）/ 纯纸白 */
export function loadBgMode(): BgMode {
  try {
    return localStorage.getItem(KEY_BG) === 'paper' ? 'paper' : 'candy'
  } catch {
    return 'candy'
  }
}
export function saveBgMode(mode: BgMode) {
  try {
    localStorage.setItem(KEY_BG, mode)
  } catch {
    /* ignore */
  }
}

/* ---------------- 个性化记忆开关 ---------------- */

const KEY_MEMORY = 'socho:memory-enabled'

/** 个性化记忆（默认开）：关闭后不再把本地档案注入 AI 对话 */
export function loadMemoryEnabled(): boolean {
  try {
    return localStorage.getItem(KEY_MEMORY) !== 'off'
  } catch {
    return true
  }
}
export function saveMemoryEnabled(on: boolean) {
  try {
    localStorage.setItem(KEY_MEMORY, on ? 'on' : 'off')
  } catch {
    /* ignore */
  }
}

/* ---------------- 深度思考模式开关 ---------------- */

const KEY_REASONER = 'socho:reasoner-enabled'

/** 深度思考模式（默认关）：开启后 DeepSeek 请求改用 deepseek-reasoner */
export function loadReasonerEnabled(): boolean {
  try {
    return localStorage.getItem(KEY_REASONER) === 'on'
  } catch {
    return false
  }
}
export function saveReasonerEnabled(on: boolean) {
  try {
    localStorage.setItem(KEY_REASONER, on ? 'on' : 'off')
  } catch {
    /* ignore */
  }
}

/* ---------------- 3D 动物皮肤 ---------------- */

const KEY_SKINS = 'socho:skins'

/** 每只动物的皮肤选择：botId → 皮肤 id */
export function loadSkins(): Record<string, string> {
  return read<Record<string, string>>(KEY_SKINS, {})
}
export function saveSkins(skins: Record<string, string>) {
  write(KEY_SKINS, skins)
}
