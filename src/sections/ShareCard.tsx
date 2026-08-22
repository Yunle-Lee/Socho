import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import QRCode from 'qrcode'
import type { Profile } from '@/types'

/**
 * 「今日历程分享卡」：手动 canvas 绘制手绘风卡片（可靠、字体可控），
 * 二维码用 qrcode 包生成后 drawImage 嵌入（墨黑色 + 圆角容器）。
 */

export interface ShareStats {
  miles: number
  footprints: number
  medalsToday: number
  todosToday: number
}

interface Props {
  profile: Profile | null
  stats: ShareStats
  onClose: () => void
  /** 用户点击「保存图片」后触发埋点 */
  onShared: () => void
}

const W = 880
const H = 1180
const INK = '#1a1a1a'
const PAPER = '#fdfcf8'

function playfulSummary(s: ShareStats): string {
  if (s.footprints === 0) return '今天刚出发，明天一定会更精彩！'
  let t = `今天在丝路上走了 ${s.miles} 里，留下 ${s.footprints} 个足迹`
  if (s.todosToday > 0) t += `，顺手搞定了 ${s.todosToday} 件事`
  if (s.medalsToday > 0) t += `，还解锁了 ${s.medalsToday} 枚勋章`
  return `${t}！`
}

/** 手绘感抖动圆角矩形（描两遍、轻微旋转） */
function doodleRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  for (const [dx, dy, rot] of [
    [0, 0, 0],
    [2.5, -2, 0.004],
  ] as const) {
    ctx.save()
    ctx.translate(x + w / 2 + dx, y + h / 2 + dy)
    ctx.rotate(rot)
    ctx.beginPath()
    ctx.roundRect(-w / 2, -h / 2, w, h, r)
    ctx.stroke()
    ctx.restore()
  }
}

async function drawCard(
  canvas: HTMLCanvasElement,
  profile: Profile | null,
  stats: ShareStats,
  qrText: string,
) {
  await document.fonts.ready
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, W, H)

  // 纸底 + 外框
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = INK
  ctx.lineWidth = 6
  ctx.lineCap = 'round'
  doodleRect(ctx, 24, 24, W - 48, H - 48, 42)

  const cx = W / 2
  const nickname = profile?.nickname || '旅行者'
  const today = new Date()
  const dateLabel = `${today.getFullYear()} 年 ${today.getMonth() + 1} 月 ${today.getDate()} 日`

  // 标题
  ctx.textAlign = 'center'
  ctx.fillStyle = INK
  ctx.font = "84px 'Gochi Hand', 'Caveat', cursive"
  ctx.fillText('Socho', cx, 140)
  ctx.font = "44px 'Gochi Hand', 'Caveat', cursive"
  ctx.fillText('· 今 日 历 程 ·', cx, 200)

  // 头像圈 + 昵称
  ctx.beginPath()
  ctx.arc(cx, 300, 52, 0, Math.PI * 2)
  ctx.fillStyle = profile?.avatarColor ?? '#dbefff'
  ctx.fill()
  ctx.lineWidth = 5
  ctx.stroke()
  ctx.font = '52px sans-serif'
  ctx.fillText('😊', cx, 318)
  ctx.font = "46px 'Gochi Hand', 'Caveat', cursive"
  ctx.fillText(nickname, cx, 410)
  ctx.font = "700 24px 'Nunito', sans-serif"
  ctx.fillStyle = 'rgba(26,26,26,0.55)'
  ctx.fillText(profile?.signature || dateLabel, cx, 448)
  if (profile?.signature) ctx.fillText(dateLabel, cx, 480)

  // 数据 2x2 卡片
  const cells: Array<[string, string, string]> = [
    ['🐫', `${stats.miles}`, '今日里程（里）'],
    ['🚩', `${stats.footprints}`, '足迹'],
    ['🏅', `${stats.medalsToday}`, '今日解锁勋章'],
    ['✅', `${stats.todosToday}`, '完成待办'],
  ]
  const cw = 330
  const ch = 130
  const gx = (W - cw * 2 - 28) / 2
  cells.forEach(([icon, num, label], i) => {
    const x = gx + (i % 2) * (cw + 28)
    const y = 510 + Math.floor(i / 2) * (ch + 24)
    ctx.fillStyle = ['#fff3c4', '#dbefff', '#ffe0e8', '#b8e6b0'][i]
    ctx.beginPath()
    ctx.roundRect(x, y, cw, ch, 26)
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = INK
    doodleRect(ctx, x, y, cw, ch, 26)
    ctx.textAlign = 'left'
    ctx.font = '40px sans-serif'
    ctx.fillStyle = INK
    ctx.fillText(icon, x + 22, y + 62)
    ctx.font = "700 44px 'Nunito', sans-serif"
    ctx.fillText(num, x + 84, y + 62)
    ctx.font = "700 22px 'Nunito', sans-serif"
    ctx.fillStyle = 'rgba(26,26,26,0.55)'
    ctx.fillText(label, x + 22, y + 102)
  })

  // 俏皮总结
  ctx.textAlign = 'center'
  ctx.fillStyle = INK
  ctx.font = "700 30px 'Nunito', sans-serif"
  const summary = playfulSummary(stats)
  // 简单按字数折行
  const line1 = summary.length > 22 ? summary.slice(0, 22) : summary
  const line2 = summary.length > 22 ? summary.slice(22) : ''
  ctx.fillText(line1, cx, 860)
  if (line2) ctx.fillText(line2, cx, 902)

  // 二维码（墨黑色 + 圆角容器）
  const qrCanvas = document.createElement('canvas')
  await QRCode.toCanvas(qrCanvas, qrText, {
    width: 230,
    margin: 1,
    color: { dark: '#1a1a1a', light: '#fdfcf8' },
  })
  const qx = cx - 135
  const qy = 930
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.roundRect(qx, qy, 270, 270, 28)
  ctx.fill()
  ctx.lineWidth = 4
  doodleRect(ctx, qx, qy, 270, 270, 28)
  ctx.drawImage(qrCanvas, qx + 20, qy + 20, 230, 230)
  ctx.font = "700 20px 'Nunito', sans-serif"
  ctx.fillStyle = 'rgba(26,26,26,0.5)'
  ctx.fillText('扫码看看我今天的足迹', cx, qy + 300)
  ctx.textAlign = 'center'
}

export default function ShareCard({ profile, stats, onClose, onShared }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)

  const nickname = profile?.nickname || '旅行者'
  const today = new Date()
  const dateLabel = `${today.getFullYear()}-${`${today.getMonth() + 1}`.padStart(2, '0')}-${`${today.getDate()}`.padStart(2, '0')}`
  const qrText = `【Socho 今日历程】${nickname} ${dateLabel}：走了 ${stats.miles} 里 · ${stats.footprints} 个足迹 · ${stats.medalsToday} 枚勋章 · ${stats.todosToday} 件待办完成。来和我一起聊天吧！`

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    drawCard(canvas, profile, stats, qrText)
      .then(() => setReady(true))
      .catch((e) => console.warn('[Socho] 分享卡渲染失败：', e))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const save = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = `socho-journey-${dateLabel}.png`
    a.click()
    onShared()
  }

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-[#1a1a1a]/40 p-4" onClick={onClose}>
      <div
        className="msg-pop flex max-h-[92vh] flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="doodle overflow-hidden bg-white p-2">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            className="h-auto max-h-[70vh] w-auto max-w-[86vw] rounded-2xl"
          />
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={save}
            disabled={!ready}
            className="doodle-pill wiggle bg-[#fff3c4] px-5 py-2 font-body text-sm font-extrabold disabled:opacity-40"
          >
            💾 保存图片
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
    </div>
  )
}
