import { useMemo, useState } from 'react'
import { Trash2, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import type { TodoItem } from '@/types'

interface Props {
  todos: TodoItem[]
  onAdd: (text: string) => void
  onToggle: (id: string) => void
  onDelete: (id: string) => void
  onClearDone: () => void
  onClose: () => void
}

/** 便签淡色底轮换：淡黄 / 淡粉 / 淡蓝 */
const NOTE_COLORS = ['#fff3c4', '#ffe0e8', '#dbefff']

function fmtCreated(ts: number): string {
  const d = new Date(ts)
  return `${d.getMonth() + 1}月${d.getDate()}日 ${`${d.getHours()}`.padStart(2, '0')}:${`${d.getMinutes()}`.padStart(2, '0')}`
}

/** ✅ 待办墙：手绘便签全屏面板（进行中 / 已完成 分区 + 今日进度条） */
export default function TodoPanel({ todos, onAdd, onToggle, onDelete, onClearDone, onClose }: Props) {
  const [draft, setDraft] = useState('')

  const doing = useMemo(() => todos.filter((t) => !t.done).sort((a, b) => a.createdAt - b.createdAt), [todos])
  const done = useMemo(() => todos.filter((t) => t.done).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0)), [todos])
  const total = todos.length
  const pct = total === 0 ? 0 : Math.round((done.length / total) * 100)

  const add = () => {
    const text = draft.trim()
    if (!text) return
    onAdd(text)
    setDraft('')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a1a1a]/20 p-4" onClick={onClose}>
      <div
        className="doodle msg-pop relative flex h-[82vh] w-full max-w-3xl flex-col bg-[#fdfcf8] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部：标题 + 今日完成进度 */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <h2 className="font-hand shrink-0 text-4xl">✅ 待办墙</h2>
            <div className="flex min-w-0 items-center gap-2">
              {/* 涂鸦进度条 */}
              <div className="doodle-pill h-5 w-36 overflow-hidden bg-white shadow-none sm:w-48">
                <div
                  className="h-full bg-[#b8e6b0] transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="font-hand shrink-0 text-xl leading-none">
                {done.length}/{total}
              </span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {done.length > 0 && (
              <button
                type="button"
                onClick={onClearDone}
                className="doodle-pill wiggle bg-white px-3 py-1.5 font-body text-xs font-extrabold hover:bg-[#ffe0e8]"
              >
                清空已完成（{done.length}）
              </button>
            )}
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

        {/* 新增输入条 */}
        <div className="mt-4 flex gap-2">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
            placeholder="写一张新便签，回车贴上墙…"
            maxLength={60}
            className="doodle-soft h-11 border-[3px] border-[#1a1a1a] bg-white font-body text-sm shadow-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a]"
          />
          <button
            type="button"
            onClick={add}
            disabled={!draft.trim()}
            className="doodle-pill wiggle shrink-0 bg-[#fff3c4] px-5 font-body text-sm font-extrabold disabled:opacity-40"
          >
            贴上
          </button>
        </div>

        {/* 便签墙 */}
        <div className="chat-scroll mt-4 flex-1 overflow-y-auto px-1 pb-2 pr-2 pt-3">
          {total === 0 && (
            <p className="font-body pt-10 text-center text-sm font-semibold text-[#1a1a1a]/50">
              墙上还空空的，
              <br />
              贴一张便签开始吧～
            </p>
          )}

          {/* 进行中 */}
          {doing.length > 0 && (
            <>
              <div className="mb-3 flex items-center gap-2">
                <span className="doodle-pill bg-[#dbefff] px-3 py-0.5 font-hand text-lg">进行中</span>
                <span className="font-body text-[10px] font-bold text-[#1a1a1a]/40">{doing.length} 张</span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
                {doing.map((t, i) => (
                  <StickyNote
                    key={t.id}
                    todo={t}
                    color={NOTE_COLORS[i % NOTE_COLORS.length]}
                    rotate={i % 2 === 0 ? -1.6 : 1.4}
                    onToggle={onToggle}
                    onDelete={onDelete}
                  />
                ))}
              </div>
            </>
          )}

          {/* 已完成 */}
          {done.length > 0 && (
            <>
              <div className="mb-3 mt-6 flex items-center gap-2">
                <span className="doodle-pill bg-[#b8e6b0] px-3 py-0.5 font-hand text-lg">已完成</span>
                <span className="font-body text-[10px] font-bold text-[#1a1a1a]/40">{done.length} 张</span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
                {done.map((t, i) => (
                  <StickyNote
                    key={t.id}
                    todo={t}
                    color="#e9e7e0"
                    rotate={i % 2 === 0 ? 1.2 : -1.2}
                    onToggle={onToggle}
                    onDelete={onDelete}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/** 单张便签：涂鸦勾选 + 创建时间 + hover 删除 */
function StickyNote({
  todo,
  color,
  rotate,
  onToggle,
  onDelete,
}: {
  todo: TodoItem
  color: string
  rotate: number
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}) {
  return (
    <div
      className="sticky-note doodle-soft group flex min-h-[92px] flex-col px-3 pb-2 pt-3.5"
      style={{ backgroundColor: color, transform: `rotate(${rotate}deg)` }}
    >
      <div className="flex items-start gap-2">
        {/* 涂鸦勾选框 */}
        <button
          type="button"
          title={todo.done ? '取消完成' : '完成'}
          onClick={() => onToggle(todo.id)}
          className={`doodle-circle mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center bg-white transition-colors ${
            todo.done ? 'bg-[#b8e6b0]' : 'hover:bg-[#fff3c4]'
          }`}
        >
          {todo.done && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="todo-check">
              <path
                d="M5 13 L10 18 L19 7"
                stroke="#1a1a1a"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </button>
        <span
          className={`font-body min-w-0 flex-1 break-all text-sm font-bold leading-snug ${
            todo.done ? 'text-[#1a1a1a]/40 line-through decoration-2' : ''
          }`}
        >
          {todo.text}
        </span>
        <button
          type="button"
          title="删除"
          onClick={() => onDelete(todo.id)}
          className="doodle-circle flex h-6 w-6 shrink-0 items-center justify-center bg-white text-[#1a1a1a]/50 opacity-0 transition-opacity hover:bg-[#ffe0e8] hover:text-[#1a1a1a] group-hover:opacity-100"
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={2.6} />
        </button>
      </div>
      <div className="font-body mt-auto pt-1 text-right text-[10px] font-bold text-[#1a1a1a]/40">
        {fmtCreated(todo.createdAt)}
      </div>
    </div>
  )
}
