import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { CamelIcon } from '@/components/doodle/badges'
import type { JourneyEvent, Profile } from '@/types'

/**
 * 今日丝路：用户独特的今日历程路线。
 * 路径由今天的真实事件逐段画出——事件即路标，按时间沿蜿蜒路径排布，
 * 已发生部分赭红实线，最后留一段虚线「未完待续…」。
 */

interface Props {
  events: JourneyEvent[]
  /** 今日里程（里） */
  miles: number
  profile: Profile | null
  /** 下一档驿站奖励预告（还差 X 里） */
  nextReward?: { name: string; stationName: string; remaining: number }
  onClose: () => void
  onShare: () => void
}

interface Pt {
  x: number
  y: number
}

const INK = '#1a1a1a'
// 蜿蜒前行的路径（左下 → 右上）
const PATH_D =
  'M 70 480 C 170 430, 150 350, 270 335 C 390 320, 380 230, 500 225 C 620 220, 630 145, 750 155 C 845 163, 880 115, 945 85'

function fmtTime(ts: number): string {
  const d = new Date(ts)
  return `${`${d.getHours()}`.padStart(2, '0')}:${`${d.getMinutes()}`.padStart(2, '0')}`
}

export default function TodayJourney({ events, miles, profile, nextReward, onClose, onShare }: Props) {
  const pathRef = useRef<SVGPathElement>(null)
  const [pts, setPts] = useState<Pt[]>([])
  const [selected, setSelected] = useState<JourneyEvent | null>(null)

  const n = events.length
  // 已走比例：最后一个路标在 n/(n+1) 处，之后留一段虚线
  const progress = n === 0 ? 0 : n / (n + 1)

  useEffect(() => {
    const path = pathRef.current
    if (!path) return
    const len = path.getTotalLength()
    setPts(
      events.map((_, i) => {
        const p = path.getPointAtLength(((i + 1) / (n + 1)) * len)
        return { x: p.x, y: p.y }
      }),
    )
  }, [events, n])

  const nickname = profile?.nickname || '旅行者'
  const today = new Date()
  const dateLabel = `${today.getMonth() + 1} 月 ${today.getDate()} 日`

  return (
    <div className="fixed inset-0 z-50 bg-[#fdfcf8]/95 p-4 sm:p-8" onClick={onClose}>
      <div
        className="doodle msg-pop relative mx-auto flex h-full max-w-6xl flex-col overflow-hidden bg-[#fdf6e3] p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶栏 */}
        <div className="flex flex-wrap items-center gap-3 px-2">
          <h2 className="font-hand text-4xl">🐫 {nickname}的今日丝路</h2>
          <span className="doodle-pill bg-[#fff3c4] px-4 py-1.5 font-body text-sm font-extrabold">
            {dateLabel} · 今天走了 {miles} 里 · {n} 个足迹
          </span>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onShare}
              className="doodle-pill wiggle bg-[#ffe0e8] px-4 py-1.5 font-body text-sm font-extrabold"
            >
              📮 分享今日
            </button>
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

        {/* 地图 */}
        <div className="relative min-h-0 flex-1">
          {n === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3">
              <CamelIcon size={110} />
              <p className="font-hand text-3xl text-[#1a1a1a]/60">今天还没出发</p>
              <p className="font-body text-sm font-bold text-[#1a1a1a]/45">
                去聊一句、勾个待办、传个附件……每一步都会变成路上的路标 🚩
              </p>
            </div>
          ) : (
            <svg viewBox="0 0 1000 560" className="h-full w-full" preserveAspectRatio="xMidYMid meet">
              {/* 装饰：虚线沙丘 + 小旗 */}
              <g stroke={INK} strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.3">
                <path d="M120 180 q36 -22 80 0 q36 -22 72 0" strokeDasharray="2 8" />
                <path d="M620 480 q40 -26 90 0 q50 -26 100 0" strokeDasharray="2 8" />
                <path d="M420 120 l30 -34 l30 34" strokeDasharray="2 8" />
              </g>

              {/* 路径：全程虚线底 + 已走部分赭红实线 */}
              <path
                ref={pathRef}
                d={PATH_D}
                fill="none"
                stroke={INK}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="3 14"
                opacity="0.4"
              />
              <path
                d={PATH_D}
                fill="none"
                stroke="#e07a5f"
                strokeWidth="5"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray={`${progress * 100} 100`}
              />

              {/* 未完待续标记 */}
              <text
                x="950"
                y="60"
                textAnchor="end"
                fontSize="20"
                fill="#9a968c"
                style={{ fontFamily: "'Gochi Hand', 'Caveat', cursive" }}
              >
                未完待续…
              </text>

              {/* 路标节点 */}
              {events.map((ev, i) => {
                const pt = pts[i]
                if (!pt) return null
                return (
                  <g
                    key={ev.id}
                    transform={`translate(${pt.x}, ${pt.y})`}
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelected(ev)
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <path
                      d="M0 -21 C 12 -21, 21 -12, 21 0 C 21 12, 12 21, -1 21 C -13 21, -21 12, -21 -1 C -21 -13, -12 -20, 0 -21 Z"
                      fill="#fff3c4"
                      stroke={INK}
                      strokeWidth="3"
                    />
                    <text y="1" textAnchor="middle" dominantBaseline="central" fontSize="20">
                      {ev.icon}
                    </text>
                    <text
                      y="38"
                      textAnchor="middle"
                      fontSize="14"
                      fill={INK}
                      style={{ fontFamily: "'Nunito', sans-serif", fontWeight: 800 }}
                    >
                      {fmtTime(ev.at)}
                    </text>
                  </g>
                )
              })}

              {/* 小骆驼在最新路标处 */}
              {pts.length > 0 && (
                <g transform={`translate(${pts[pts.length - 1].x}, ${pts[pts.length - 1].y})`}>
                  <g className="camel-bob" transform="translate(-36, -92)">
                    <CamelIcon size={72} />
                  </g>
                  <text
                    y="-52"
                    x="30"
                    fontSize="16"
                    fill={INK}
                    style={{ fontFamily: "'Gochi Hand', 'Caveat', cursive" }}
                  >
                    {nickname}走到这啦
                  </text>
                </g>
              )}
            </svg>
          )}

          {/* 路标详情小卡 */}
          {selected && (
            <div className="doodle msg-pop absolute bottom-4 left-4 w-72 bg-[#fdfcf8] p-4">
              <div className="flex items-center gap-2">
                <span className="doodle-circle flex h-9 w-9 items-center justify-center bg-[#fff3c4] text-lg">
                  {selected.icon}
                </span>
                <div className="font-body text-sm font-extrabold">
                  {fmtTime(selected.at)} 的足迹
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="doodle-circle ml-auto flex h-7 w-7 items-center justify-center bg-white"
                >
                  <X className="h-4 w-4" strokeWidth={2.6} />
                </button>
              </div>
              <p className="font-body mt-2 text-sm font-semibold text-[#1a1a1a]/70">
                {selected.desc}
              </p>
            </div>
          )}
        </div>

        {/* 底部小字 + 下一档奖励预告 */}
        {nextReward && (
          <p className="font-body px-2 pt-2 text-center text-xs font-extrabold text-[#1a1a1a]/60">
            🎁 再走 {nextReward.remaining} 里抵达「{nextReward.stationName}」，解锁奖励「{nextReward.name}」
          </p>
        )}
        <p className="font-body px-2 pb-1 pt-1 text-center text-xs font-bold text-[#1a1a1a]/40">
          每聊 1 条消息 +10 里 · 昨天的历程可以在「📜 打开记录」里按天回看
        </p>
      </div>
    </div>
  )
}
