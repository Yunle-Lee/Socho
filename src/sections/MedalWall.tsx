import { useState } from 'react'
import { X } from 'lucide-react'
import { MedalBadge, StationIcon } from '@/components/doodle/badges'
import {
  loadSeenMedals,
  localDate,
  markMedalSeen,
  MEDALS,
  RARITY_META,
  type AchievementState,
  type MedalDef,
  type UnlockRecord,
} from '@/lib/achievements'

interface Props {
  state: AchievementState
  onClose: () => void
}

function fmt(ts: number): string {
  const d = new Date(ts)
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')} ${`${d.getHours()}`.padStart(2, '0')}:${`${d.getMinutes()}`.padStart(2, '0')}`
}

/** 勋章墙 overlay：稀有度勋章网格 + 📜 打开记录 */
export default function MedalWall({ state, onClose }: Props) {
  const [tab, setTab] = useState<'medals' | 'records'>('medals')
  const [detail, setDetail] = useState<MedalDef | null>(null)
  const [seen, setSeen] = useState<string[]>(() => loadSeenMedals())

  const unlockedCount = MEDALS.filter((m) => state.unlockedMedals[m.id] !== undefined).length

  const openDetail = (m: MedalDef) => {
    setDetail(m)
    if (state.unlockedMedals[m.id] !== undefined && !seen.includes(m.id)) {
      markMedalSeen(m.id)
      setSeen((prev) => [...prev, m.id])
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a1a1a]/20 p-4" onClick={onClose}>
      <div
        className="doodle msg-pop relative flex h-[82vh] w-full max-w-3xl flex-col bg-[#fdfcf8] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h2 className="font-hand text-4xl">🏅 勋章墙</h2>
            <span className="doodle-pill bg-[#fff3c4] px-3 py-1 font-body text-sm font-extrabold">
              已解锁 {unlockedCount} / {MEDALS.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="doodle-soft flex gap-1 bg-white p-1">
              {(
                [
                  ['medals', '🎖 勋章'],
                  ['records', '📜 打开记录'],
                ] as const
              ).map(([t, label]) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`rounded-full px-3 py-1 font-body text-sm font-extrabold transition-colors ${
                    tab === t ? 'bg-[#dbefff] border-2 border-[#1a1a1a]' : 'hover:bg-[#f5f2e9]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="doodle-circle wiggle flex h-10 w-10 items-center justify-center bg-white"
              title="关闭"
            >
              <X className="h-5 w-5" strokeWidth={2.6} />
            </button>
          </div>
        </div>

        {/* 内容 */}
        {tab === 'medals' ? (
          <div className="chat-scroll mt-5 grid flex-1 grid-cols-3 gap-x-4 gap-y-5 overflow-y-auto px-1 pb-2 pr-2 pt-2 sm:grid-cols-4">
            {MEDALS.map((m) => {
              const at = state.unlockedMedals[m.id]
              const unlocked = at !== undefined
              const isNew = unlocked && !seen.includes(m.id)
              const rarity = RARITY_META[m.rarity]
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => openDetail(m)}
                  className={`bot-card doodle-soft relative flex flex-col items-center gap-1 px-2 pb-3 pt-4 ${
                    unlocked ? `${rarity.card} ${m.rarity !== 'common' ? 'medal-shine' : ''}` : 'bg-[#f5f3ec]'
                  }`}
                >
                  {isNew && <span className="medal-new-tag">NEW</span>}
                  <span className={unlocked ? 'medal-sway' : ''}>
                    <MedalBadge medal={m} locked={!unlocked} size={58} />
                  </span>
                  <span className={`font-hand text-xl leading-none ${unlocked ? '' : 'text-[#1a1a1a]/45'}`}>
                    {m.name}
                  </span>
                  <span
                    className={`doodle-pill px-2 py-px font-body text-[10px] font-extrabold shadow-none ${
                      unlocked ? rarity.pill : 'bg-[#e9e7e0] text-[#1a1a1a]/45'
                    }`}
                  >
                    {rarity.label}
                  </span>
                  <span className="font-body text-center text-[10px] font-bold leading-tight text-[#1a1a1a]/50">
                    {unlocked ? `🎉 ${fmt(at).slice(0, 10)}` : m.condition}
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          <RecordsTimeline records={state.records} />
        )}

        {/* 勋章详情小卡 */}
        {detail && (
          <div
            className="absolute inset-0 z-10 flex items-center justify-center bg-[#fdfcf8]/60"
            onClick={() => setDetail(null)}
          >
            <div
              className="doodle msg-pop flex w-80 flex-col items-center gap-2 bg-[#fdfcf8] p-6 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <MedalBadge medal={detail} locked={state.unlockedMedals[detail.id] === undefined} size={104} />
              <div className="font-hand text-3xl leading-none">{detail.name}</div>
              <span
                className={`doodle-pill px-3 py-0.5 font-body text-xs font-extrabold ${
                  RARITY_META[detail.rarity].pill
                }`}
              >
                {RARITY_META[detail.rarity].label}勋章
              </span>
              <p className="font-body text-sm font-bold text-[#1a1a1a]/60">
                {state.unlockedMedals[detail.id] !== undefined
                  ? `${detail.cheer} · 解锁于 ${fmt(state.unlockedMedals[detail.id])}`
                  : `解锁条件：${detail.condition}`}
              </p>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="doodle-pill wiggle mt-1 bg-[#fff3c4] px-4 py-1 font-body text-xs font-extrabold"
              >
                知道啦
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** 📜 打开记录：手绘卷轴风时间线（按天分组，可回看昨日历程） */
function RecordsTimeline({ records }: { records: UnlockRecord[] }) {
  if (records.length === 0) {
    return (
      <p className="font-body mt-10 text-center text-sm font-semibold text-[#1a1a1a]/50">
        还没有打开记录，去聊天、传附件、捏 Bot 就能解锁啦～
      </p>
    )
  }

  // 按天分组（records 新的在前，组内保持时间倒序）
  const groups: Array<{ day: string; label: string; items: UnlockRecord[] }> = []
  const today = localDate()
  const yesterday = localDate(new Date(Date.now() - 86400000))
  for (const r of records) {
    const day = localDate(new Date(r.at))
    let g = groups.find((x) => x.day === day)
    if (!g) {
      const d = new Date(r.at)
      const label =
        day === today
          ? '今天'
          : day === yesterday
            ? '昨天'
            : `${d.getMonth() + 1} 月 ${d.getDate()} 日`
      g = { day, label, items: [] }
      groups.push(g)
    }
    g.items.push(r)
  }

  return (
    <div className="chat-scroll mt-4 flex-1 space-y-5 overflow-y-auto px-2 pr-3">
      {groups.map((g) => (
        <div key={g.day}>
          <div className="mb-2 flex items-center gap-2">
            <span className="doodle-pill bg-[#dbefff] px-3 py-0.5 font-hand text-lg">{g.label}</span>
            <span className="font-body text-[10px] font-bold text-[#1a1a1a]/40">
              {g.items.length} 条
            </span>
          </div>
          <div className="relative space-y-3 border-l-4 border-dashed border-[#1a1a1a]/25 pl-5">
            {g.items.map((r) => (
              <div key={r.id} className="doodle-soft msg-pop relative flex items-center gap-3 bg-white px-4 py-2.5">
                <span className="doodle-circle absolute -left-[34px] top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center bg-[#fff3c4] text-[11px]">
                  {r.type === 'medal' ? '🎖' : r.type === 'reward' ? '🎁' : '🏠'}
                </span>
                {r.type === 'medal' ? (
                  <span className="font-hand shrink-0 text-lg">勋章</span>
                ) : r.type === 'reward' ? (
                  <span className="font-hand shrink-0 text-lg">奖励</span>
                ) : (
                  <span className="shrink-0">
                    <StationIcon unlocked size={34} />
                  </span>
                )}
                <div className="min-w-0">
                  <div className="font-body text-sm font-extrabold">
                    解锁「{r.name}」
                    <span className="ml-2 text-[10px] font-bold text-[#1a1a1a]/40">{fmt(r.at)}</span>
                  </div>
                  <div className="font-body truncate text-xs font-semibold text-[#1a1a1a]/55">
                    {r.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
