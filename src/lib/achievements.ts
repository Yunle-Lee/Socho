/**
 * Socho 成就引擎：勋章 + 丝绸之路驿站 + 打开记录。
 *
 * - 行为埋点统一走 trackEvent(type, payload)，在 Home.tsx 各处调用
 * - 统计指标 / 解锁状态 / 打开记录持久化到 localStorage（socho:achievements）
 * - 首次运行自动初始化；重复解锁幂等（已解锁不再触发）
 * - trackEvent 同步写入「今日历程」（socho:journey-YYYY-MM-DD，事件即路标）
 */

import type { JourneyEvent } from '@/types'
import { rewardForStation } from '@/lib/rewards'

const KEY = 'socho:achievements'
const MAX_RECORDS = 100

/* ---------------- 数据结构 ---------------- */

export interface AchievementStats {
  /** 消息总数（也驱动丝路里程：1 条 = 10 里） */
  messages: number
  /** 对话过的 Bot id 列表 */
  botsChatted: string[]
  /** 自建 Bot 数 */
  customBots: number
  /** 题库命中数 */
  bankHits: number
  /** 联网检索成功数 */
  webSearches: number
  /** 附件上传数（按类型分开） */
  attachments: { image: number; folder: number; zip: number }
  /** 语音输入发送消息次数 */
  voiceInputs: number
  /** 累计完成待办数 */
  todosDone: number
  /** 今日完成待办数（日期 + 计数） */
  todosTodayDate: string
  todosTodayCount: number
  /** 分享今日历程次数 */
  shares: number
  /** 今日消息数（日期 + 计数，驱动「今日里程」） */
  msgTodayDate: string
  todayMessages: number
  /** 是否在深夜（23:00-5:00）发过消息 */
  nightOwl: boolean
  /** 使用过的日期（YYYY-MM-DD） */
  daysUsed: string[]
}

export interface UnlockRecord {
  id: string
  type: 'medal' | 'station' | 'reward'
  name: string
  desc: string
  at: number
}

export interface AchievementState {
  stats: AchievementStats
  /** medalId → 解锁时间戳 */
  unlockedMedals: Record<string, number>
  /** stationId → 解锁时间戳 */
  unlockedStations: Record<string, number>
  /** 打开记录，新的在前 */
  records: UnlockRecord[]
}

/* ---------------- 勋章定义 ---------------- */

export type MedalVariant = 'circle' | 'star' | 'shield' | 'flower' | 'drop' | 'hex'

/** 稀有度：普通 / 稀有 / 史诗 / 传说 */
export type MedalRarity = 'common' | 'rare' | 'epic' | 'legendary'

export const RARITY_META: Record<MedalRarity, { label: string; card: string; pill: string }> = {
  common: { label: '普通', card: 'bg-white', pill: 'bg-[#f5f2e9]' },
  rare: { label: '稀有', card: 'bg-[#eaf5ff]', pill: 'bg-[#dbefff]' },
  epic: { label: '史诗', card: 'bg-[#fff0f4]', pill: 'bg-[#ffe0e8]' },
  legendary: { label: '传说', card: 'bg-[#fff8dd]', pill: 'bg-[#fff3c4]' },
}

export interface MedalDef {
  id: string
  name: string
  /** 解锁条件（未解锁时显示） */
  condition: string
  /** 解锁记录里的俏皮描述 */
  cheer: string
  emoji: string
  /** 徽章底形状（每枚不同） */
  variant: MedalVariant
  /** 徽章底色 */
  color: string
  /** 绶带配色 */
  ribbon: string
  rarity: MedalRarity
  check: (s: AchievementStats, stationCount: number) => boolean
}

export const MEDALS: MedalDef[] = [
  {
    id: 'first-chat', name: '初出茅庐', condition: '完成第 1 次对话',
    cheer: '发出了第一条消息，旅程开始！', emoji: '🌱', variant: 'circle', color: '#b8e6b0', ribbon: '#ff9fb0', rarity: 'common',
    check: (s) => s.messages >= 1,
  },
  {
    id: 'social', name: '社交达人', condition: '和 4 个不同 Bot 聊过',
    cheer: '和 4 位 Bot 都打过招呼啦～', emoji: '🤝', variant: 'flower', color: '#dbefff', ribbon: '#ffb26e', rarity: 'rare',
    check: (s) => s.botsChatted.length >= 4,
  },
  {
    id: 'creator', name: '造物主', condition: '创建 1 个自定义 Bot',
    cheer: '亲手捏了一个新 Bot！', emoji: '🛠️', variant: 'shield', color: '#d6c4f5', ribbon: '#7ec8f5', rarity: 'rare',
    check: (s) => s.customBots >= 1,
  },
  {
    id: 'reader', name: '博览群书', condition: '题库命中 1 次',
    cheer: '第一次尝到题库速答的甜头', emoji: '📖', variant: 'hex', color: '#fff3c4', ribbon: '#a3d9a5', rarity: 'rare',
    check: (s) => s.bankHits >= 1,
  },
  {
    id: 'web-surfer', name: '联网高手', condition: '联网模式检索 1 次',
    cheer: '第一次连上外面的世界', emoji: '🌐', variant: 'drop', color: '#dbefff', ribbon: '#ff9fb0', rarity: 'epic',
    check: (s) => s.webSearches >= 1,
  },
  {
    id: 'collector', name: '收藏家', condition: '累计上传 5 个附件',
    cheer: '附件已经攒了 5 个啦', emoji: '🧺', variant: 'star', color: '#ffe0e8', ribbon: '#ffd66e', rarity: 'rare',
    check: (s) => s.attachments.image + s.attachments.folder + s.attachments.zip >= 5,
  },
  {
    id: 'artist', name: '艺术家', condition: '发送 1 张图片',
    cheer: '发出了第一张图片', emoji: '🎨', variant: 'flower', color: '#ffe0e8', ribbon: '#7ec8f5', rarity: 'rare',
    check: (s) => s.attachments.image >= 1,
  },
  {
    id: 'packer', name: '打包大师', condition: '上传 1 个文件夹或压缩包',
    cheer: '整个资料包都搬来了', emoji: '📦', variant: 'hex', color: '#fff3c4', ribbon: '#c9a7f0', rarity: 'rare',
    check: (s) => s.attachments.folder + s.attachments.zip >= 1,
  },
  {
    id: 'chatterbox', name: '话痨', condition: '累计发送 50 条消息',
    cheer: '已经聊了 50 条，根本停不下来', emoji: '💬', variant: 'star', color: '#b8e6b0', ribbon: '#ffb26e', rarity: 'rare',
    check: (s) => s.messages >= 50,
  },
  {
    id: 'night-owl', name: '夜猫子', condition: '在 23:00–5:00 之间发消息',
    cheer: '深夜还在和 Socho 聊天', emoji: '🦉', variant: 'drop', color: '#d6c4f5', ribbon: '#1a1a1a', rarity: 'legendary',
    check: (s) => s.nightOwl,
  },
  {
    id: 'silk-starter', name: '丝路启程', condition: '解锁第一个丝路驿站',
    cheer: '商队从长安出发了！', emoji: '🐫', variant: 'shield', color: '#ffd66e', ribbon: '#ff9fb0', rarity: 'rare',
    check: (_s, stations) => stations >= 1,
  },
  {
    id: 'regular', name: '坚持不懈', condition: '累计 3 天使用 Socho',
    cheer: '第三天也来报到，好习惯养成中', emoji: '🔥', variant: 'star', color: '#ffe0e8', ribbon: '#a3d9a5', rarity: 'epic',
    check: (s) => s.daysUsed.length >= 3,
  },
  {
    id: 'voice', name: '声控达人', condition: '用语音输入发送 1 条消息',
    cheer: '动口不动手，第一条语音消息发出！', emoji: '🎙️', variant: 'circle', color: '#dbefff', ribbon: '#c9a7f0', rarity: 'rare',
    check: (s) => s.voiceInputs >= 1,
  },
  {
    id: 'tidy', name: '有条不紊', condition: '完成 1 个待办',
    cheer: '勾掉第一件待办，清爽！', emoji: '✅', variant: 'hex', color: '#b8e6b0', ribbon: '#7ec8f5', rarity: 'common',
    check: (s) => s.todosDone >= 1,
  },
  {
    id: 'daily-done', name: '今日事今日毕', condition: '一天完成 5 个待办',
    cheer: '一天搞定 5 件事，执行力拉满', emoji: '🏆', variant: 'star', color: '#fff3c4', ribbon: '#ff9fb0', rarity: 'epic',
    check: (s) => s.todosTodayCount >= 5,
  },
  {
    id: 'postcard', name: '远方来信', condition: '第一次分享今日历程',
    cheer: '把今天的足迹寄给了远方', emoji: '📮', variant: 'flower', color: '#ffe0e8', ribbon: '#ffd66e', rarity: 'legendary',
    check: (s) => s.shares >= 1,
  },
]

/* ---------------- 丝绸之路驿站 ---------------- */

export interface StationDef {
  id: string
  name: string
  /** 里程门槛（里） */
  miles: number
  intro: string
}

export const STATIONS: StationDef[] = [
  { id: 'changan', name: '长安', miles: 0, intro: '丝绸之路的起点，驼铃声从这里响起，满载丝绸与瓷器西行。' },
  { id: 'yumen', name: '玉门关', miles: 100, intro: '「春风不度玉门关」——出了这道关，就是茫茫大漠。' },
  { id: 'dunhuang', name: '敦煌', miles: 250, intro: '莫高窟的壁画在这里静静伫立，记录千年的往来商旅。' },
  { id: 'loulan', name: '楼兰', miles: 450, intro: '沉睡在黄沙下的神秘古城，丝绸之路上的传奇一站。' },
  { id: 'kashgar', name: '喀什', miles: 700, intro: '帕米尔高原脚下的巴扎之城，东西货物在此交汇。' },
  { id: 'samarkand', name: '撒马尔罕', miles: 1000, intro: '中亚的蓝色明珠，丝路上最繁华的十字路口。' },
  { id: 'baghdad', name: '巴格达', miles: 1400, intro: '智慧宫的学者们在这里翻译着来自远方的典籍。' },
  { id: 'rome', name: '罗马', miles: 2000, intro: '万里丝路的西端终点，东方的丝绸曾让罗马贵族疯狂。' },
]

export const MAX_MILES = STATIONS[STATIONS.length - 1].miles
export const MILES_PER_MESSAGE = 10

/* ---------------- 引擎 ---------------- */

function defaultStats(): AchievementStats {
  return {
    messages: 0,
    botsChatted: [],
    customBots: 0,
    bankHits: 0,
    webSearches: 0,
    attachments: { image: 0, folder: 0, zip: 0 },
    voiceInputs: 0,
    todosDone: 0,
    todosTodayDate: '',
    todosTodayCount: 0,
    shares: 0,
    msgTodayDate: '',
    todayMessages: 0,
    nightOwl: false,
    daysUsed: [],
  }
}

export function loadAchievements(): AchievementState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AchievementState
      return {
        stats: { ...defaultStats(), ...parsed.stats, attachments: { ...defaultStats().attachments, ...parsed.stats?.attachments } },
        unlockedMedals: parsed.unlockedMedals ?? {},
        unlockedStations: parsed.unlockedStations ?? {},
        records: Array.isArray(parsed.records) ? parsed.records.slice(0, MAX_RECORDS) : [],
      }
    }
  } catch {
    /* 损坏则重建 */
  }
  const fresh: AchievementState = {
    stats: defaultStats(),
    unlockedMedals: {},
    unlockedStations: {},
    records: [],
  }
  save(fresh)
  return fresh
}

function save(state: AchievementState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    console.warn('[Socho] 成就数据写入 localStorage 失败（配额不足），本次仅在内存中生效')
  }
}

let recordSeq = 0
function makeRecord(type: 'medal' | 'station' | 'reward', name: string, desc: string): UnlockRecord {
  return { id: `r-${Date.now().toString(36)}-${recordSeq++}`, type, name, desc, at: Date.now() }
}

export interface TrackResult {
  state: AchievementState
  /** 本次事件新解锁的记录（可能为空） */
  unlocks: UnlockRecord[]
}

export type TrackEventType =
  | 'message' // payload: { botId, botName, hour }
  | 'bot-chat' // payload: { botId } 切换/新建 Bot 对话
  | 'bot-created' // payload: { name }
  | 'bank-hit'
  | 'web-search'
  | 'voice-input'
  | 'todo-done' // payload: { text }
  | 'share'
  | 'attachment' // payload: { kind: 'image' | 'folder' | 'zip' }

export function trackEvent(
  type: TrackEventType,
  payload?: Record<string, unknown>,
): TrackResult {
  const state = loadAchievements()
  const s = state.stats
  const today = localDate()

  // 今日历程路标（事件即路标）
  const journey: Array<{ icon: string; desc: string; key?: string }> = []

  switch (type) {
    case 'message': {
      s.messages += 1
      if (s.msgTodayDate !== today) {
        s.msgTodayDate = today
        s.todayMessages = 0
      }
      s.todayMessages += 1
      const botId = payload?.botId as string | undefined
      if (botId && !s.botsChatted.includes(botId)) s.botsChatted.push(botId)
      const hour = typeof payload?.hour === 'number' ? payload.hour : new Date().getHours()
      if (hour >= 23 || hour < 5) s.nightOwl = true
      if (!s.daysUsed.includes(today)) s.daysUsed.push(today)
      const botName = (payload?.botName as string | undefined) ?? 'Bot'
      journey.push({ icon: '💬', desc: `和${botName}聊了聊`, key: `msg:${botId ?? ''}` })
      break
    }
    case 'bot-chat': {
      const botId = payload?.botId as string | undefined
      if (botId && !s.botsChatted.includes(botId)) s.botsChatted.push(botId)
      break
    }
    case 'bot-created': {
      s.customBots += 1
      const name = (payload?.name as string | undefined) ?? '新 Bot'
      journey.push({ icon: '🛠️', desc: `捏了一个新 Bot「${name}」` })
      break
    }
    case 'bank-hit':
      s.bankHits += 1
      journey.push({ icon: '📚', desc: '题库秒答了一个问题' })
      break
    case 'web-search':
      s.webSearches += 1
      journey.push({ icon: '🌐', desc: '联网检索了一波' })
      break
    case 'voice-input':
      s.voiceInputs += 1
      journey.push({ icon: '🎙️', desc: '用语音发了一条消息' })
      break
    case 'todo-done': {
      s.todosDone += 1
      if (s.todosTodayDate !== today) {
        s.todosTodayDate = today
        s.todosTodayCount = 0
      }
      s.todosTodayCount += 1
      const text = (payload?.text as string | undefined) ?? ''
      journey.push({ icon: '✅', desc: `完成了待办「${text.slice(0, 14)}」` })
      break
    }
    case 'share':
      s.shares += 1
      journey.push({ icon: '📮', desc: '分享了今日历程' })
      break
    case 'attachment': {
      const kind = payload?.kind as 'image' | 'folder' | 'zip' | undefined
      if (kind) {
        s.attachments[kind] += 1
        journey.push({
          icon: '📎',
          desc: kind === 'image' ? '上传了一张图片' : '上传了一个资料包',
        })
      }
      break
    }
  }

  const miles = s.messages * MILES_PER_MESSAGE
  const unlocks: UnlockRecord[] = []

  // 1) 驿站：里程达到门槛即解锁（幂等；驿站记录保留在「打开记录」里）
  //    驿站附带的奖励（皮肤/头像）同步生成「🎁 奖励」记录 + 今日丝路路标
  for (const st of STATIONS) {
    if (miles >= st.miles && state.unlockedStations[st.id] === undefined) {
      state.unlockedStations[st.id] = Date.now()
      unlocks.push(makeRecord('station', st.name, `商队抵达「${st.name}」（${st.miles} 里）`))
      const reward = rewardForStation(st.id)
      if (reward) {
        unlocks.push(
          makeRecord('reward', reward.name, `抵达「${st.name}」的谢礼：${reward.desc}`),
        )
        journey.push({ icon: '🎁', desc: `解锁了奖励「${reward.name}」` })
      }
    }
  }

  // 2) 勋章（驿站先结算，「丝路启程」这类依赖驿站数的勋章才能同次触发）
  const stationCount = Object.keys(state.unlockedStations).length
  for (const m of MEDALS) {
    if (state.unlockedMedals[m.id] === undefined && m.check(s, stationCount)) {
      state.unlockedMedals[m.id] = Date.now()
      unlocks.push(makeRecord('medal', m.name, m.cheer))
    }
  }

  if (unlocks.length > 0) {
    state.records = [...unlocks.reverse(), ...state.records].slice(0, MAX_RECORDS)
    for (const u of unlocks) {
      if (u.type === 'medal') journey.push({ icon: '🏅', desc: `解锁了勋章「${u.name}」` })
    }
  }

  // 3) 写入今日历程
  if (journey.length > 0) appendTodayJourney(journey)

  save(state)
  return { state, unlocks }
}

/** 当前总里程 */
export function totalMiles(state: AchievementState): number {
  return state.stats.messages * MILES_PER_MESSAGE
}

/** 今日里程（今日消息数 × 每条理） */
export function todayMiles(state: AchievementState): number {
  return state.stats.msgTodayDate === localDate() ? state.stats.todayMessages * MILES_PER_MESSAGE : 0
}

/** 今日完成待办数 */
export function todayTodosDone(state: AchievementState): number {
  return state.stats.todosTodayDate === localDate() ? state.stats.todosTodayCount : 0
}

/* ---------------- 今日历程（socho:journey-YYYY-MM-DD） ---------------- */

/** 本地日期 YYYY-MM-DD（本地时区，不是 UTC） */
export function localDate(d = new Date()): string {
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`
}

const journeyKey = (date: string) => `socho:journey-${date}`

export function loadJourney(date = localDate()): JourneyEvent[] {
  try {
    const raw = localStorage.getItem(journeyKey(date))
    const arr = raw ? (JSON.parse(raw) as JourneyEvent[]) : []
    return Array.isArray(arr) ? arr.sort((a, b) => a.at - b.at) : []
  } catch {
    return []
  }
}

export function loadTodayJourney(): JourneyEvent[] {
  return loadJourney(localDate())
}

let journeySeq = 0
function appendTodayJourney(evs: Array<{ icon: string; desc: string; key?: string }>) {
  try {
    const key = journeyKey(localDate())
    const existing = loadJourney()
    const now = Date.now()
    const fresh: JourneyEvent[] = []
    for (const e of evs) {
      // 带 key 的事件（如「和某 Bot 聊了聊」）当天只记一次
      if (e.key && existing.some((x) => x.key === e.key)) continue
      fresh.push({
        id: `j-${now.toString(36)}-${journeySeq++}`,
        type: e.icon,
        icon: e.icon,
        desc: e.desc,
        key: e.key,
        at: now,
      })
    }
    if (fresh.length === 0) return
    localStorage.setItem(key, JSON.stringify([...existing, ...fresh]))
  } catch {
    console.warn('[Socho] 今日历程写入失败（配额不足）')
  }
}

/* ---------------- 勋章「NEW」角标（查看后消失） ---------------- */

const SEEN_KEY = 'socho:medals-seen'

export function loadSeenMedals(): string[] {
  try {
    const raw = localStorage.getItem(SEEN_KEY)
    const arr = raw ? JSON.parse(raw) : []
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

export function markMedalSeen(id: string) {
  try {
    const seen = loadSeenMedals()
    if (!seen.includes(id)) localStorage.setItem(SEEN_KEY, JSON.stringify([...seen, id]))
  } catch {
    /* ignore */
  }
}
