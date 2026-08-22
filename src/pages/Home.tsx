import { useCallback, useEffect, useMemo, useState } from 'react'
import ChatPanel, { type SendMeta } from '@/sections/ChatPanel'
import BotSidebar from '@/sections/BotSidebar'
import Mascot3D from '@/sections/Mascot3D'
import SettingsDialog from '@/sections/SettingsDialog'
import NavRail, { type NavPanel } from '@/sections/NavRail'
import HistoryDrawer from '@/sections/HistoryDrawer'
import BankDrawer from '@/sections/BankDrawer'
import MedalWall from '@/sections/MedalWall'
import TodayJourney from '@/sections/TodayJourney'
import ShareCard from '@/sections/ShareCard'
import ProfileDialog from '@/sections/ProfileDialog'
import TodoPanel from '@/sections/TodoPanel'
import UnlockToast from '@/sections/UnlockToast'
import {
  loadAchievements,
  loadTodayJourney,
  localDate,
  todayMiles,
  todayTodosDone,
  totalMiles,
  trackEvent,
  type AchievementState,
  type TrackEventType,
  type UnlockRecord,
} from '@/lib/achievements'
import { buildUserMemoryContext } from '@/lib/memoryContext'
import {
  AVATAR_REWARDS,
  SKIN_REWARDS,
  nextLockedReward,
  unlockedRewards,
} from '@/lib/rewards'
import { DEFAULT_BOTS } from '@/data/bots'
import type { QAItem } from '@/data/questionBank'
import { matchQuestionBank, mergeQuestionBank } from '@/lib/questionBankMatch'
import { attachmentsToPrompt } from '@/lib/attachments'
import { splitReply, streamAIReply } from '@/lib/deepseek'
import { searchWeb } from '@/lib/webSearch'
import {
  loadApiKey,
  loadBgMode,
  loadCustomBots,
  loadCustomQA,
  loadMemoryEnabled,
  loadProfile,
  loadReasonerEnabled,
  loadSearchKey,
  loadSearchProvider,
  loadSessions,
  loadSkins,
  loadTodos,
  saveApiKey,
  saveBgMode,
  saveCustomBots,
  saveCustomQA,
  saveMemoryEnabled,
  saveProfile,
  saveReasonerEnabled,
  saveSearchKey,
  saveSearchProvider,
  saveSessions,
  saveSkins,
  saveTodos,
  type BgMode,
} from '@/lib/storage'
import type {
  ApiMessage,
  Attachment,
  Bot,
  ChatMessage,
  ChatSession,
  JourneyEvent,
  Profile,
  SearchProvider,
  TodoItem,
} from '@/types'

let seq = 0
const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${seq++}`

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** 新建会话：带上该 Bot 的开场白（人设问候） */
function newSession(bot: Bot): ChatSession {
  const s: ChatSession = {
    id: nextId('s'),
    botId: bot.id,
    title: '',
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
  if (bot.greeting) {
    s.messages.push({
      id: nextId('m'),
      role: 'assistant',
      content: bot.greeting,
      createdAt: Date.now(),
    })
  }
  return s
}

export default function Home() {
  const [customBots, setCustomBots] = useState<Bot[]>(() => loadCustomBots())
  const [sessions, setSessions] = useState<ChatSession[]>(() => loadSessions())
  const [activeSessionId, setActiveSessionId] = useState<string>('')
  const [customQA, setCustomQA] = useState<QAItem[]>(() => loadCustomQA())
  const [apiKey, setApiKey] = useState<string>(() => loadApiKey())
  const [searchProvider, setSearchProvider] = useState<SearchProvider>(() => loadSearchProvider())
  const [searchKey, setSearchKey] = useState<string>(() => loadSearchKey())
  const [webMode, setWebMode] = useState(false)
  const [thinking, setThinking] = useState(false) // 忙：请求 + 分段播放期间禁用发送
  const [typing, setTyping] = useState(false) // 「对方正在输入…」指示
  const [speaking, setSpeaking] = useState(false) // 流式播放期间 → 3D 动物说话动画
  const [panel, setPanel] = useState<NavPanel>('none')
  const [ach, setAch] = useState<AchievementState>(() => loadAchievements())
  const [toasts, setToasts] = useState<UnlockRecord[]>([])
  const [celebrateCount, setCelebrateCount] = useState(0)
  const [profile, setProfile] = useState<Profile | null>(() => loadProfile())
  const [profileOpen, setProfileOpen] = useState(false)
  const [todos, setTodos] = useState<TodoItem[]>(() => loadTodos())
  const [journey, setJourney] = useState<JourneyEvent[]>(() => loadTodayJourney())
  const [shareOpen, setShareOpen] = useState(false)
  const [bgMode, setBgMode] = useState<BgMode>(() => loadBgMode())
  const [memoryOn, setMemoryOn] = useState(() => loadMemoryEnabled())
  const [reasonerOn, setReasonerOn] = useState(() => loadReasonerEnabled())
  const [deepThinking, setDeepThinking] = useState(false) // reasoner 思维链阶段
  const [skins, setSkins] = useState<Record<string, string>>(() => loadSkins())

  // 首次使用：弹出欢迎卡引导设置昵称和头像
  useEffect(() => {
    if (!profile) setProfileOpen(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** 成就埋点：更新统计 → 结算勋章/驿站 → 刷新今日历程 → toast + 3D 欢呼 */
  const track = useCallback((events: Array<[TrackEventType, Record<string, unknown>?]>) => {
    const allUnlocks: UnlockRecord[] = []
    let latest: AchievementState | null = null
    for (const [t, p] of events) {
      const r = trackEvent(t, p)
      latest = r.state
      allUnlocks.push(...r.unlocks)
    }
    if (latest) setAch(latest)
    setJourney(loadTodayJourney())
    if (allUnlocks.length > 0) {
      setToasts((prev) => [...prev, ...allUnlocks])
      setCelebrateCount((c) => c + 1)
      for (const u of allUnlocks) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((x) => x.id !== u.id))
        }, 3800)
      }
    }
  }, [])

  const bots = useMemo(() => [...DEFAULT_BOTS, ...customBots], [customBots])
  const bankItems = useMemo(() => mergeQuestionBank(customQA), [customQA])

  // 兜底：保证永远有一个活跃会话
  useEffect(() => {
    if (sessions.length === 0) {
      const s = newSession(DEFAULT_BOTS[0])
      setSessions([s])
      setActiveSessionId(s.id)
    } else if (!sessions.some((s) => s.id === activeSessionId)) {
      const latest = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt)[0]
      setActiveSessionId(latest.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessions])

  const activeSession = sessions.find((s) => s.id === activeSessionId)
  const activeBot = bots.find((b) => b.id === activeSession?.botId) ?? bots[0]
  const messages = activeSession?.messages ?? []

  useEffect(() => saveCustomBots(customBots), [customBots])
  useEffect(() => saveSessions(sessions), [sessions])
  useEffect(() => saveCustomQA(customQA), [customQA])
  useEffect(() => saveTodos(todos), [todos])

  const handleSaveProfile = useCallback((p: Profile) => {
    setProfile(p)
    saveProfile(p)
  }, [])

  const handleBgModeChange = useCallback((m: BgMode) => {
    setBgMode(m)
    saveBgMode(m)
  }, [])

  const handleToggleMemory = useCallback((on: boolean) => {
    setMemoryOn(on)
    saveMemoryEnabled(on)
  }, [])

  const handleToggleReasoner = useCallback((on: boolean) => {
    setReasonerOn(on)
    saveReasonerEnabled(on)
  }, [])

  /* ---- 驿站奖励：皮肤换装（空字符串 = 恢复默认配色） ---- */
  const handleSkinChange = useCallback((botId: string, skinId: string) => {
    setSkins((prev) => {
      const next = { ...prev }
      if (skinId) next[botId] = skinId
      else delete next[botId]
      saveSkins(next)
      return next
    })
  }, [])

  /* ---- 待办 ---- */
  const handleAddTodo = useCallback((text: string) => {
    setTodos((prev) => [...prev, { id: nextId('t'), text, done: false, createdAt: Date.now() }])
  }, [])

  const handleToggleTodo = useCallback(
    (id: string) => {
      const target = todos.find((t) => t.id === id)
      setTodos((prev) =>
        prev.map((t) =>
          t.id === id
            ? { ...t, done: !t.done, doneAt: !t.done ? Date.now() : undefined }
            : t,
        ),
      )
      if (target && !target.done) track([['todo-done', { text: target.text }]])
    },
    [todos, track],
  )

  const handleDeleteTodo = useCallback((id: string) => {
    setTodos((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const handleClearDone = useCallback(() => {
    setTodos((prev) => prev.filter((t) => !t.done))
  }, [])

  const handleSaveKey = useCallback((key: string) => {
    setApiKey(key)
    saveApiKey(key)
  }, [])

  const handleSaveSearch = useCallback((provider: SearchProvider, key: string) => {
    setSearchProvider(provider)
    setSearchKey(key)
    saveSearchProvider(provider)
    saveSearchKey(key)
  }, [])

  const handleCreateBot = useCallback(
    (bot: Bot) => {
      setCustomBots((prev) => [...prev, bot])
      const s = newSession(bot)
      setSessions((prev) => [...prev, s])
      setActiveSessionId(s.id)
      track([['bot-created', { name: bot.name }]])
    },
    [track],
  )

  /** 切换 Bot：有会话则跳到最近的会话，没有则新建一个（带开场白） */
  const handleSelectBot = useCallback(
    (botId: string) => {
      if (activeSession?.botId === botId) return
      track([['bot-chat', { botId }]])
      const latest = sessions
        .filter((s) => s.botId === botId)
        .sort((a, b) => b.updatedAt - a.updatedAt)[0]
      if (latest) {
        setActiveSessionId(latest.id)
      } else {
        const bot = bots.find((b) => b.id === botId) ?? bots[0]
        const s = newSession(bot)
        setSessions((prev) => [...prev, s])
        setActiveSessionId(s.id)
      }
    },
    [activeSession, bots, sessions, track],
  )

  const handleSelectSession = useCallback((sessionId: string) => {
    setActiveSessionId(sessionId)
    setPanel('none')
  }, [])

  const handleNewSession = useCallback(() => {
    const s = newSession(activeBot)
    setSessions((prev) => [...prev, s])
    setActiveSessionId(s.id)
  }, [activeBot])

  const handleDeleteSession = useCallback((sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId))
    // 若删的是当前会话，兜底 effect 会自动切到最近一条（或新建）
  }, [])

  const handleAddQA = useCallback((item: QAItem) => {
    setCustomQA((prev) => [...prev, item])
  }, [])

  const handleDeleteQA = useCallback((id: string) => {
    setCustomQA((prev) => prev.filter((q) => q.id !== id))
  }, [])

  const pushMessage = useCallback(
    (sessionId: string, msg: ChatMessage) => {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                messages: [...s.messages, msg],
                updatedAt: Date.now(),
                // 标题取首条用户消息（纯附件消息用占位标题）
                title:
                  s.title ||
                  (msg.role === 'user'
                    ? msg.content.slice(0, 16) ||
                      (msg.attachments?.length ? `📎 ${msg.attachments[0].name}` : '')
                    : s.title),
              }
            : s,
        ),
      )
    },
    [],
  )

  /** 流式播放：逐字更新某条消息内容 */
  const updateMessage = useCallback((sessionId: string, msgId: string, content: string) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              messages: s.messages.map((m) => (m.id === msgId ? { ...m, content } : m)),
              updatedAt: Date.now(),
            }
          : s,
      ),
    )
  }, [])

  /** 打字机：带随机抖动，不太机械 */
  const typewrite = useCallback(
    (sessionId: string, msgId: string, full: string) =>
      new Promise<void>((resolve) => {
        let i = 0
        const tick = () => {
          i += 1 + (Math.random() < 0.25 ? 1 : 0)
          if (i >= full.length) {
            updateMessage(sessionId, msgId, full)
            resolve()
            return
          }
          updateMessage(sessionId, msgId, full.slice(0, i))
          setTimeout(tick, 16 + Math.random() * 42)
        }
        tick()
      }),
    [updateMessage],
  )

  const handleSend = useCallback(
    async (text: string, attachments: Attachment[] = [], meta?: SendMeta) => {
      if (thinking || !activeSession) return
      const bot = activeBot
      const sessionId = activeSession.id

      const userMsg: ChatMessage = {
        id: nextId('m'),
        role: 'user',
        content: text,
        attachments: attachments.length > 0 ? attachments : undefined,
        webMode,
        createdAt: Date.now(),
      }
      pushMessage(sessionId, userMsg)
      setThinking(true)

      // 成就埋点：消息（里程/深夜/天数）+ 附件分类计数 + 语音输入
      const events: Array<[TrackEventType, Record<string, unknown>?]> = [
        ['message', { botId: bot.id, botName: bot.name, hour: new Date().getHours() }],
      ]
      for (const a of attachments) events.push(['attachment', { kind: a.kind }])
      if (meta?.voice) events.push(['voice-input'])
      track(events)

      // 发给 API 的用户文本：正文 + 附件上下文（图片占位 / 资料包提取文本）
      const attachmentContext = attachments.length > 0 ? attachmentsToPrompt(attachments) : ''
      const apiUserText = attachmentContext
        ? `${text || '（用户发送了附件）'}\n\n${attachmentContext}`
        : text

      try {
        // 1) 先撞题库（题库速答保持秒回，不走打字机）
        const hit = matchQuestionBank(text, bankItems)
        if (hit) {
          track([['bank-hit']])
          await sleep(450)
          pushMessage(sessionId, {
            id: nextId('m'),
            role: 'assistant',
            content: hit.answer,
            fromBank: true,
            createdAt: Date.now(),
          })
          return
        }

        // 2) 「对方正在输入…」：随机 0.8-2 秒，时长随消息长度
        setTyping(true)
        const waitMs = 800 + Math.min(text.length * 15, 900) + Math.random() * 300

        // 3) 联网模式：真实检索（Tavily / Bocha），失败回退演示来源
        let sources: ChatMessage['sources']
        let sourcesDemo = false
        let references: ChatMessage['sources']
        if (webMode) {
          const outcome = await searchWeb(text, searchProvider, searchKey)
          sources = outcome.sources
          sourcesDemo = outcome.demo
          if (!outcome.demo) {
            references = outcome.sources
            track([['web-search']]) // 仅真实检索成功计入成就
          }
        }

        // 4) SSE 流式调 DeepSeek（注入语气种子 + 用户本地档案，可在设置中关闭）
        const history: ApiMessage[] = [
          ...messages.map((m) => ({ role: m.role, content: m.content })),
          { role: 'user' as const, content: apiUserText },
        ]
        const memoryNote = memoryOn ? buildUserMemoryContext(bot, bots) : undefined
        const [reply] = await Promise.all([
          streamAIReply({
            apiKey,
            bot,
            bots,
            history,
            webMode,
            references,
            memoryNote,
            reasoner: reasonerOn,
            onReasoning: () => setDeepThinking(true), // 思维链开始：气泡显示「深度思考中…🤔」
          }),
          sleep(waitMs),
        ])
        setTyping(false)
        setDeepThinking(false)

        // 5) 分段连发：拆 1-3 段，每段独立气泡，段间再亮一次「正在输入」
        const segments = splitReply(reply.text)
        setSpeaking(true) // 3D 动物说话动画开
        for (let i = 0; i < segments.length; i++) {
          const isLast = i === segments.length - 1
          if (i > 0) {
            setTyping(true)
            await sleep(380 + Math.random() * 550)
            setTyping(false)
          }
          const msgId = nextId('m')
          pushMessage(sessionId, {
            id: msgId,
            role: 'assistant',
            content: '',
            demo: isLast ? reply.demo : undefined, // 演示提示只挂最后一段
            reasoned: isLast ? reply.reasoned : undefined, // 💭 深度思考角标只挂最后一段
            sources: isLast ? sources : undefined, // 来源卡片只挂最后一段
            sourcesDemo: isLast ? sourcesDemo : undefined,
            createdAt: Date.now(),
          })
          await typewrite(sessionId, msgId, segments[i])
        }
        setSpeaking(false)
      } finally {
        setTyping(false)
        setDeepThinking(false)
        setSpeaking(false)
        setThinking(false)
      }
    },
    [ach, activeBot, activeSession, apiKey, bankItems, memoryOn, messages, pushMessage, reasonerOn, searchKey, searchProvider, sessions, thinking, track, typewrite, webMode],
  )

  // 3D 区域宽度随动物数量伸缩
  const mascotWidth = Math.min(150 + bots.length * 66, 560)
  const drawerOpen = panel === 'history' || panel === 'bank'

  // 今日数据（历程 / 分享卡用）
  const todayStr = localDate()
  const shareStats = {
    miles: todayMiles(ach),
    footprints: journey.length,
    medalsToday: ach.records.filter(
      (r) => r.type === 'medal' && localDate(new Date(r.at)) === todayStr,
    ).length,
    todosToday: todayTodosDone(ach),
  }

  // 驿站奖励：已解锁皮肤 / 头像选项 / 下一档预告
  const unlockedRewardList = unlockedRewards(ach.unlockedStations)
  const unlockedSkinList = SKIN_REWARDS.filter((s) => unlockedRewardList.some((r) => r.id === s.id))
  const avatarRewards = AVATAR_REWARDS.map((r) => {
    const locked = ach.unlockedStations[r.stationId] === undefined
    return {
      kind: r.avatarKind!,
      name: r.name,
      locked,
      hint: `到达「${r.stationName}」（${r.miles} 里）解锁`,
    }
  })
  const nextReward = (() => {
    const r = nextLockedReward(ach.unlockedStations)
    if (!r) return undefined
    return { name: r.name, stationName: r.stationName, remaining: Math.max(0, r.miles - totalMiles(ach)) }
  })()

  return (
    <div
      className={`flex min-h-screen items-center justify-center p-4 sm:p-8 ${
        bgMode === 'candy' ? 'bg-candy' : 'bg-[#fdfcf8]'
      }`}
    >
      {/* 主窗口：粗黑边框大圆角矩形（糖果模式下 95% 纸白，浮在糖果世界上） */}
      <main
        className={`doodle relative flex h-[86vh] w-full max-w-6xl overflow-hidden ${
          bgMode === 'candy' ? 'bg-[#fdfcf8]/95' : 'bg-[#fdfcf8]'
        }`}
      >
        {/* 左侧窄边导航 */}
        <div className="py-4 pl-4">
          <NavRail
            active={panel}
            onToggle={setPanel}
            profile={profile}
            onProfileClick={() => setProfileOpen(true)}
          />
        </div>

        {/* 聊天区 */}
        <section className="relative flex min-w-0 flex-1 flex-col">
          {/* 顶部标题栏 + 3D 动物园 */}
          <header className="relative flex h-[132px] items-center justify-center px-6">
            <div
              className="pointer-events-none absolute left-4 top-0 h-[132px] sm:left-8"
              style={{ width: mascotWidth }}
            >
              <Mascot3D
                className="pointer-events-auto h-full w-full"
                bots={bots}
                activeBotId={activeBot.id}
                onSelect={handleSelectBot}
                celebrate={celebrateCount}
                speaking={speaking}
                skins={skins}
                unlockedSkins={unlockedSkinList}
                onSkinChange={handleSkinChange}
              />
            </div>
            <h1 className="font-hand select-none text-5xl tracking-wide">Socho</h1>
            <div className="absolute right-6 top-5">
              <SettingsDialog
                apiKey={apiKey}
                onSave={handleSaveKey}
                searchProvider={searchProvider}
                searchKey={searchKey}
                onSaveSearch={handleSaveSearch}
                memoryEnabled={memoryOn}
                onToggleMemory={handleToggleMemory}
                reasonerEnabled={reasonerOn}
                onToggleReasoner={handleToggleReasoner}
              />
            </div>
          </header>

          <div className="min-h-0 flex-1">
            <ChatPanel
              bot={activeBot}
              messages={messages}
              thinking={thinking}
              typing={typing}
              deepThinking={deepThinking}
              webMode={webMode}
              onToggleWeb={() => setWebMode((v) => !v)}
              onSend={handleSend}
            />
          </div>
        </section>

        {/* 右侧 Bot 栏 */}
        <div className="w-[250px] shrink-0 p-4 pl-2 sm:w-[280px]">
          <BotSidebar
            bots={bots}
            activeBotId={activeBot.id}
            onSelect={handleSelectBot}
            onCreateBot={handleCreateBot}
            avatarRewards={avatarRewards}
          />
        </div>

        {/* 抽屉遮罩（overlay 方案：浮在聊天区上方） */}
        {drawerOpen && (
          <div
            className="absolute inset-0 z-20 bg-[#1a1a1a]/10"
            onClick={() => setPanel('none')}
            aria-hidden
          />
        )}

        {/* 左侧抽屉（会话历史 / 题库管理共用滑出容器） */}
        <div
          className={`absolute bottom-4 left-[92px] top-4 z-30 w-[290px] transition-transform duration-300 ${
            drawerOpen ? 'translate-x-0' : '-translate-x-[130%]'
          }`}
          style={{ transitionTimingFunction: 'cubic-bezier(0.34, 1.4, 0.64, 1)' }}
        >
          <div className="doodle h-full bg-[#fdfcf8]">
            {panel === 'history' && (
              <HistoryDrawer
                sessions={sessions}
                bots={bots}
                activeSessionId={activeSessionId}
                onSelect={handleSelectSession}
                onNewSession={handleNewSession}
                onDelete={handleDeleteSession}
              />
            )}
            {panel === 'bank' && (
              <BankDrawer items={bankItems} onAdd={handleAddQA} onDelete={handleDeleteQA} />
            )}
          </div>
        </div>
      </main>

      {/* 待办墙 / 勋章墙 / 今日丝路 overlay */}
      {panel === 'todos' && (
        <TodoPanel
          todos={todos}
          onAdd={handleAddTodo}
          onToggle={handleToggleTodo}
          onDelete={handleDeleteTodo}
          onClearDone={handleClearDone}
          onClose={() => setPanel('none')}
        />
      )}
      {panel === 'medals' && <MedalWall state={ach} onClose={() => setPanel('none')} />}
      {panel === 'silkroad' && (
        <TodayJourney events={journey} miles={shareStats.miles} profile={profile} nextReward={nextReward}
          onClose={() => setPanel('none')} onShare={() => setShareOpen(true)} />
      )}
      {shareOpen && (
        <ShareCard profile={profile} stats={shareStats} onClose={() => setShareOpen(false)}
          onShared={() => track([['share']])} />
      )}

      {/* 个人账号 / 欢迎卡 */}
      <ProfileDialog
        profile={profile}
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        onSave={handleSaveProfile}
        bgMode={bgMode}
        onBgModeChange={handleBgModeChange}
        avatarRewards={avatarRewards}
      />

      {/* 解锁庆祝 toast */}
      <UnlockToast records={toasts} />
    </div>
  )
}
