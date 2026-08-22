/**
 * 用户档案汇总：从 localStorage 实时读取全部本地数据，
 * 汇总成结构化对象 + 紧凑中文文本（注入 DeepSeek system 消息用），
 * 并为本地演示模式提供档案问答模板。
 *
 * 体积控制：足迹 / 待办 / 勋章清单各取最近 8 条，超出折叠为「等 N 条」，
 * 整体目标 ~800 字以内。
 */

import {
  loadAchievements,
  loadTodayJourney,
  localDate,
  todayMiles,
  MEDALS,
} from '@/lib/achievements'
import { loadProfile, loadSessions, loadTodos } from '@/lib/storage'
import type { Bot } from '@/types'

const LIST_CAP = 8

export interface UserMemory {
  nickname: string
  signature: string
  /** 账号创建第几天（首日 = 1；未设置账号为 0） */
  accountDays: number
  medalsUnlocked: Array<{ name: string; date: string }>
  medalsLocked: Array<{ name: string; condition: string }>
  medalTotal: number
  milesToday: number
  messagesToday: number
  /** 今日足迹（HH:mm + 描述） */
  journey: Array<{ time: string; desc: string }>
  journeyTotal: number
  todosDoing: Array<{ text: string; created: string }>
  todosDoingTotal: number
  todosDoneToday: string[]
  todosDoneTodayTotal: number
  records: Array<{ type: 'medal' | 'station' | 'reward'; name: string }>
  /** 各 Bot 聊天统计 */
  botChats: Array<{ name: string; sessions: number; messages: number }>
  daysUsed: number
  attachments: number
  webSearches: number
  bankHits: number
  voiceInputs: number
  currentBotName: string
  period: string
  weekday: string
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

function hhmm(ts: number): string {
  const d = new Date(ts)
  return `${`${d.getHours()}`.padStart(2, '0')}:${`${d.getMinutes()}`.padStart(2, '0')}`
}

function md(ts: number): string {
  const d = new Date(ts)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

/** 实时读取 localStorage，汇总用户全部本地数据 */
export function getUserMemory(currentBot: Bot, bots: Bot[]): UserMemory {
  const ach = loadAchievements()
  const profile = loadProfile()
  const todos = loadTodos()
  const sessions = loadSessions()
  const journeyRaw = loadTodayJourney()
  const s = ach.stats
  const now = new Date()
  const h = now.getHours()
  const today = localDate()

  const medalsUnlocked = MEDALS.filter((m) => ach.unlockedMedals[m.id] !== undefined).map((m) => ({
    name: m.name,
    date: md(ach.unlockedMedals[m.id]),
  }))
  const medalsLocked = MEDALS.filter((m) => ach.unlockedMedals[m.id] === undefined).map((m) => ({
    name: m.name,
    condition: m.condition,
  }))

  const doing = todos.filter((t) => !t.done)
  const doneToday = todos.filter((t) => t.done && t.doneAt && localDate(new Date(t.doneAt)) === today)

  const botChats = bots
    .map((b) => {
      const bs = sessions.filter((x) => x.botId === b.id)
      return {
        name: b.name,
        sessions: bs.length,
        messages: bs.reduce((n, x) => n + x.messages.length, 0),
      }
    })
    .filter((x) => x.messages > 0)
    .sort((a, b) => b.messages - a.messages)

  return {
    nickname: profile?.nickname ?? '',
    signature: profile?.signature ?? '',
    accountDays: profile ? Math.max(1, Math.floor((Date.now() - profile.createdAt) / 86400000) + 1) : 0,
    medalsUnlocked,
    medalsLocked,
    medalTotal: MEDALS.length,
    milesToday: todayMiles(ach),
    messagesToday: s.msgTodayDate === today ? s.todayMessages : 0,
    journey: journeyRaw.slice(-LIST_CAP).map((e) => ({ time: hhmm(e.at), desc: e.desc })),
    journeyTotal: journeyRaw.length,
    todosDoing: doing.slice(-LIST_CAP).map((t) => ({ text: t.text, created: `${md(t.createdAt)} ${hhmm(t.createdAt)}` })),
    todosDoingTotal: doing.length,
    todosDoneToday: doneToday.slice(-LIST_CAP).map((t) => t.text),
    todosDoneTodayTotal: doneToday.length,
    records: ach.records.slice(0, 5).map((r) => ({ type: r.type, name: r.name })),
    botChats,
    daysUsed: s.daysUsed.length,
    attachments: s.attachments.image + s.attachments.folder + s.attachments.zip,
    webSearches: s.webSearches,
    bankHits: s.bankHits,
    voiceInputs: s.voiceInputs,
    currentBotName: currentBot.name,
    period:
      h < 5 ? '深夜' : h < 9 ? '清晨' : h < 12 ? '上午' : h < 14 ? '中午' : h < 18 ? '下午' : h < 23 ? '晚上' : '深夜',
    weekday: `星期${WEEKDAYS[now.getDay()]}`,
  }
}

/** 折叠列表：超出 LIST_CAP 写「等 N 条」 */
function fold<T>(items: T[], total: number, fmt: (x: T) => string, unit: string): string {
  if (items.length === 0) return '无'
  const head = items.map(fmt).join('、')
  return total > items.length ? `${head} 等 ${total} ${unit}` : head
}

/** 紧凑中文档案文本（注入 system 消息，目标 ~800 字以内） */
export function buildUserMemoryContext(currentBot: Bot, bots: Bot[]): string {
  const m = getUserMemory(currentBot, bots)
  const lines: string[] = [
    '【用户的本地档案】当用户问到关于他自己的信息（勋章、历程、待办、统计、账号等）时，根据本档案如实回答，用你自己的人设口吻自然聊出来，不要原样罗列；没被问到时不要主动背诵。',
  ]

  lines.push(
    `👤 ${m.nickname ? `昵称「${m.nickname}」` : '未设置昵称'}` +
      `${m.signature ? `，签名「${m.signature}」` : ''}` +
      `${m.accountDays > 0 ? `，来到 Socho 第 ${m.accountDays} 天` : ''}`,
  )

  lines.push(
    `🏅 勋章 ${m.medalsUnlocked.length}/${m.medalTotal}：` +
      `已解锁 ${fold(m.medalsUnlocked, m.medalsUnlocked.length, (x) => `「${x.name}」(${x.date})`, '枚')}；` +
      `未解锁 ${fold(m.medalsLocked, m.medalsLocked.length, (x) => `「${x.name}」(需${x.condition})`, '枚')}`,
  )

  lines.push(
    `🐫 今日丝路：今天走了 ${m.milesToday} 里、发了 ${m.messagesToday} 条消息；足迹 ${m.journeyTotal} 条：` +
      fold(m.journey, m.journeyTotal, (x) => `${x.time} ${x.desc}`, '条'),
  )

  lines.push(
    `✅ 待办：进行中 ${m.todosDoingTotal} 件（${fold(m.todosDoing, m.todosDoingTotal, (x) => `「${x.text}」${x.created}`, '件')}）；` +
      `今天已完成 ${m.todosDoneTodayTotal} 件${m.todosDoneTodayTotal > 0 ? `（${fold(m.todosDoneToday, m.todosDoneTodayTotal, (x) => `「${x}」`, '件')}）` : ''}`,
  )

  if (m.records.length > 0) {
    lines.push(
      `📜 最近解锁：${m.records.map((r) => `${r.type === 'medal' ? '勋章' : r.type === 'reward' ? '奖励' : '驿站'}「${r.name}」`).join('、')}`,
    )
  }

  lines.push(
    `📊 聊天统计：${m.botChats.length > 0 ? m.botChats.map((b) => `和${b.name}聊过 ${b.sessions} 次/共 ${b.messages} 条`).join('；') : '还没有聊天记录'}；` +
      `累计使用 ${m.daysUsed} 天；附件 ${m.attachments} 个、联网 ${m.webSearches} 次、题库命中 ${m.bankHits} 次、语音 ${m.voiceInputs} 次`,
  )

  lines.push(`🕐 当前：正在和「${m.currentBotName}」聊天，现在是${m.period}，${m.weekday}`)

  return lines.join('\n')
}

/** 本地演示模式的档案问答模板（分段、带 emoji） */
export function buildDemoMemoryReply(currentBot: Bot, bots: Bot[]): string {
  const m = getUserMemory(currentBot, bots)
  const who = m.nickname ? `「${m.nickname}」` : '朋友'

  const p1 = `问到这个呀，我翻了翻小手账 📒 ${who}来 Socho 已经第 ${m.accountDays || 1} 天了，现在是${m.period}，${m.weekday}。`

  const p2 =
    `🏅 勋章解锁了 ${m.medalsUnlocked.length}/${m.medalTotal} 枚` +
    (m.medalsUnlocked.length > 0 ? `：${m.medalsUnlocked.map((x) => x.name).join('、')}` : '，快去聊第一句解锁「初出茅庐」吧') +
    `。\n🐫 今天走了 ${m.milesToday} 里、发了 ${m.messagesToday} 条消息` +
    (m.journey.length > 0
      ? `，最近的足迹：${m.journey.slice(-3).map((x) => `${x.time} ${x.desc}`).join('；')}`
      : '，丝路还没留下足迹') +
    `。\n✅ 待办进行中 ${m.todosDoingTotal} 件` +
    (m.todosDoingTotal > 0 ? `（${m.todosDoing.slice(-3).map((x) => `「${x.text}」`).join('、')}）` : '') +
    `，今天已完成 ${m.todosDoneTodayTotal} 件，执行力${m.todosDoneTodayTotal >= 3 ? '拉满' : '继续加油'}！`

  const others = m.botChats.filter((b) => b.name !== m.currentBotName)
  const p3 =
    `📊 累计使用 ${m.daysUsed} 天` +
    (others.length > 0 ? `，和其他伙伴也聊过——${others.slice(0, 2).map((b) => `和${b.name} ${b.messages} 条`).join('；')}` : '') +
    `。\n（本地演示模式回答：配置 DeepSeek API Key 后，我会用更自然的口吻跟你聊这些～）`

  return `${p1}\n\n${p2}\n\n${p3}`
}
