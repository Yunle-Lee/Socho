import { useMemo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import type { QAItem } from '@/data/questionBank'

interface Props {
  items: QAItem[] // 合并后的题库（内置 + 自定义）
  onAdd: (item: QAItem) => void
  onDelete: (id: string) => void
}

/** 题库管理抽屉：查看 / 搜索 / 新增 / 删除（内置不可删） */
export default function BankDrawer({ items, onAdd, onDelete }: Props) {
  const [filter, setFilter] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [keywords, setKeywords] = useState('')

  const filtered = useMemo(() => {
    const f = filter.trim().toLowerCase()
    if (!f) return items
    return items.filter(
      (it) =>
        it.question.toLowerCase().includes(f) ||
        it.answer.toLowerCase().includes(f) ||
        it.keywords.some((k) => k.toLowerCase().includes(f)),
    )
  }, [items, filter])

  const canAdd =
    question.trim().length > 0 && answer.trim().length > 0 && keywords.trim().length > 0

  const handleAdd = () => {
    if (!canAdd) return
    onAdd({
      id: `uq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      question: question.trim(),
      answer: answer.trim(),
      keywords: keywords
        .split(/[,，、]/)
        .map((k) => k.trim())
        .filter(Boolean),
      category: '自定义',
    })
    setQuestion('')
    setAnswer('')
    setKeywords('')
    setFormOpen(false)
  }

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 px-4 pb-3 pt-4">
        <div className="flex items-center justify-between">
          <span className="font-hand text-2xl">📚 题库管理</span>
          <button
            type="button"
            onClick={() => setFormOpen((v) => !v)}
            className={`doodle-pill wiggle flex items-center gap-1 px-3 py-1.5 font-body text-xs font-extrabold ${
              formOpen ? 'bg-[#ffe0e8]' : 'bg-[#dbefff]'
            }`}
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={3} />
            新增题目
          </button>
        </div>
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="搜索问题 / 答案 / 关键词…"
          className="doodle-soft h-9 border-[3px] border-[#1a1a1a] bg-white font-body text-sm shadow-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a]"
        />
      </div>

      {formOpen && (
        <div className="doodle-soft mx-3 mb-3 space-y-2 bg-[#fdfcf8] p-3">
          <Input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="问题，如：什么是 TCP 三次握手？"
            className="h-9 border-2 border-[#1a1a1a] bg-white font-body text-sm shadow-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a]"
          />
          <Textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="答案内容…"
            rows={3}
            className="resize-none border-2 border-[#1a1a1a] bg-white font-body text-sm shadow-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a]"
          />
          <Input
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="触发关键词，用逗号分隔，如：tcp, 三次握手"
            className="h-9 border-2 border-[#1a1a1a] bg-white font-body text-sm shadow-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a]"
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleAdd}
              disabled={!canAdd}
              className="doodle-pill wiggle bg-[#fff3c4] px-4 py-1.5 font-body text-xs font-extrabold disabled:opacity-40"
            >
              保存题目
            </button>
          </div>
        </div>
      )}

      <div className="chat-scroll flex-1 space-y-2 overflow-y-auto px-3 pb-4">
        {filtered.length === 0 && (
          <p className="font-body px-2 pt-6 text-center text-sm font-semibold text-[#1a1a1a]/50">
            没有匹配的题目
          </p>
        )}
        {filtered.map((it) => (
          <div key={it.id} className="doodle-soft group relative bg-white px-3 py-2">
            <div className="flex items-center gap-2 pr-6">
              <span className="font-body truncate text-sm font-extrabold">{it.question}</span>
              {it.builtin ? (
                <span className="shrink-0 rounded-full border-2 border-[#1a1a1a] bg-[#dbefff] px-1.5 py-px font-body text-[10px] font-extrabold">
                  内置
                </span>
              ) : (
                <span className="shrink-0 rounded-full border-2 border-[#1a1a1a] bg-[#fff3c4] px-1.5 py-px font-body text-[10px] font-extrabold">
                  自定义
                </span>
              )}
            </div>
            <p className="font-body mt-0.5 line-clamp-2 text-xs font-semibold text-[#1a1a1a]/60">
              {it.answer}
            </p>
            <div className="mt-1 flex flex-wrap gap-1">
              {it.keywords.map((k) => (
                <span
                  key={k}
                  className="rounded-full border border-[#1a1a1a]/50 bg-[#fdfcf8] px-1.5 font-body text-[10px] font-bold text-[#1a1a1a]/60"
                >
                  {k}
                </span>
              ))}
            </div>
            {!it.builtin && (
              <button
                type="button"
                title="删除题目"
                onClick={() => onDelete(it.id)}
                className="doodle-circle absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center bg-white text-[#1a1a1a]/60 opacity-0 transition-opacity hover:bg-[#ffe0e8] hover:text-[#1a1a1a] group-hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={2.6} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
