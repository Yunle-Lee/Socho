import { X, Plus } from 'lucide-react'
import { DoodleAvatar } from '@/components/doodle/DoodleAvatar'
import type { Bot, ChatSession } from '@/types'

interface Props {
  sessions: ChatSession[]
  bots: Bot[]
  activeSessionId: string
  onSelect: (sessionId: string) => void
  onNewSession: () => void
  onDelete: (sessionId: string) => void
}

function fmtTime(ts: number): string {
  const d = new Date(ts)
  const mm = `${d.getMonth() + 1}`.padStart(2, '0')
  const dd = `${d.getDate()}`.padStart(2, '0')
  const hh = `${d.getHours()}`.padStart(2, '0')
  const mi = `${d.getMinutes()}`.padStart(2, '0')
  return `${mm}-${dd} ${hh}:${mi}`
}

/** 会话历史抽屉：按 Bot 分组，支持新建 / 切换 / 删除 */
export default function HistoryDrawer({
  sessions,
  bots,
  activeSessionId,
  onSelect,
  onNewSession,
  onDelete,
}: Props) {
  // 按 Bot 分组（只展示有会话的 Bot），组内按更新时间倒序
  const groups = bots
    .map((bot) => ({
      bot,
      items: sessions
        .filter((s) => s.botId === bot.id)
        .sort((a, b) => b.updatedAt - a.updatedAt),
    }))
    .filter((g) => g.items.length > 0)

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 pb-3 pt-4">
        <span className="font-hand text-2xl">💬 会话历史</span>
        <button
          type="button"
          onClick={onNewSession}
          className="doodle-pill wiggle flex items-center gap-1 bg-[#fff3c4] px-3 py-1.5 font-body text-xs font-extrabold"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={3} />
          新建会话
        </button>
      </div>

      <div className="chat-scroll flex-1 space-y-4 overflow-y-auto px-3 pb-4">
        {groups.length === 0 && (
          <p className="font-body px-2 pt-6 text-center text-sm font-semibold text-[#1a1a1a]/50">
            还没有会话记录，
            <br />
            点上面「新建会话」开始吧～
          </p>
        )}

        {groups.map(({ bot, items }) => (
          <div key={bot.id}>
            <div className="flex items-center gap-2 px-1 pb-1.5">
              <DoodleAvatar kind={bot.avatar} size={20} />
              <span className="font-hand text-lg leading-none">{bot.name}</span>
              <span className="font-body text-[10px] font-bold text-[#1a1a1a]/40">
                {items.length} 个会话
              </span>
            </div>
            <div className="space-y-2">
              {items.map((s) => {
                const active = s.id === activeSessionId
                return (
                  <div
                    key={s.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelect(s.id)}
                    onKeyDown={(e) => e.key === 'Enter' && onSelect(s.id)}
                    className={`bot-card doodle-soft group relative cursor-pointer px-3 py-2 ${
                      active ? 'bg-[#fff3c4]' : 'bg-white'
                    }`}
                  >
                    <div className="font-body truncate pr-5 text-sm font-extrabold">
                      {s.title || '新会话'}
                    </div>
                    <div className="font-body mt-0.5 text-[11px] font-semibold text-[#1a1a1a]/50">
                      {fmtTime(s.updatedAt)} · {s.messages.length} 条消息
                    </div>
                    <button
                      type="button"
                      title="删除会话"
                      onClick={(e) => {
                        e.stopPropagation()
                        onDelete(s.id)
                      }}
                      className="doodle-circle absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center bg-white text-[#1a1a1a]/60 opacity-0 transition-opacity hover:bg-[#ffe0e8] hover:text-[#1a1a1a] group-hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={3} />
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
