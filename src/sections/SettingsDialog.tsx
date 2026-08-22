import { useEffect, useState } from 'react'
import { Settings } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import type { SearchProvider } from '@/types'

interface Props {
  apiKey: string
  onSave: (key: string) => void
  searchProvider: SearchProvider
  searchKey: string
  onSaveSearch: (provider: SearchProvider, key: string) => void
  memoryEnabled: boolean
  onToggleMemory: (on: boolean) => void
  reasonerEnabled: boolean
  onToggleReasoner: (on: boolean) => void
}

const PROVIDER_OPTIONS: Array<{ value: SearchProvider; label: string; hint: string }> = [
  { value: 'none', label: '无（演示来源）', hint: '' },
  { value: 'tavily', label: 'Tavily', hint: 'tavily.com 免费申请，支持浏览器直连' },
  { value: 'bocha', label: '博查 Bocha', hint: 'bochaai.com 申请；如遇 CORS 限制需自建代理' },
]

export default function SettingsDialog({
  apiKey,
  onSave,
  searchProvider,
  searchKey,
  onSaveSearch,
  memoryEnabled,
  onToggleMemory,
  reasonerEnabled,
  onToggleReasoner,
}: Props) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(apiKey)
  const [provider, setProvider] = useState<SearchProvider>(searchProvider)
  const [searchDraft, setSearchDraft] = useState(searchKey)

  useEffect(() => {
    if (open) {
      setDraft(apiKey)
      setProvider(searchProvider)
      setSearchDraft(searchKey)
    }
  }, [open, apiKey, searchProvider, searchKey])

  const activeHint = PROVIDER_OPTIONS.find((o) => o.value === provider)?.hint

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          title="设置"
          className="doodle-circle wiggle flex h-11 w-11 items-center justify-center bg-white text-[#1a1a1a]"
        >
          <Settings className="h-5 w-5" strokeWidth={2.4} />
        </button>
      </DialogTrigger>
      <DialogContent className="doodle max-h-[88vh] overflow-y-auto border-[3px] border-[#1a1a1a] bg-[#fdfcf8] shadow-none sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-hand text-3xl">⚙️ 设置</DialogTitle>
          <DialogDescription className="font-body text-sm text-[#1a1a1a]/70">
            所有 Key 只保存在你的浏览器 localStorage 中，不会上传到别处。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          {/* DeepSeek */}
          <div className="space-y-2">
            <label className="font-body text-sm font-bold">DeepSeek API Key</label>
            <Input
              type="password"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="sk-...（platform.deepseek.com 申请）"
              className="doodle-soft border-[3px] border-[#1a1a1a] bg-white font-body shadow-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a]"
            />
            <p className="font-body text-xs text-[#1a1a1a]/60">
              未配置或请求失败时，Socho 会自动切换到本地演示模式。
            </p>
          </div>

          {/* 联网搜索 */}
          <div className="space-y-2 border-t-2 border-dashed border-[#1a1a1a]/25 pt-4">
            <label className="font-body text-sm font-bold">🔎 联网搜索提供商</label>
            <div className="flex gap-2">
              {PROVIDER_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => setProvider(o.value)}
                  className={`doodle-pill wiggle px-4 py-1.5 font-body text-sm font-extrabold ${
                    provider === o.value ? 'bg-[#dbefff]' : 'bg-white'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            {provider !== 'none' && (
              <>
                <Input
                  type="password"
                  value={searchDraft}
                  onChange={(e) => setSearchDraft(e.target.value)}
                  placeholder={
                    provider === 'tavily' ? 'tvly-...' : '博查 API Key（sk-...）'
                  }
                  className="doodle-soft border-[3px] border-[#1a1a1a] bg-white font-body shadow-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a]"
                />
                {activeHint && (
                  <p className="font-body text-xs text-[#1a1a1a]/60">{activeHint}</p>
                )}
              </>
            )}
            <p className="font-body text-xs text-[#1a1a1a]/60">
              未配置或检索失败时，「参考来源」将显示演示数据并标注。
            </p>
          </div>

          {/* 深度思考模式 */}
          <div className="space-y-2 border-t-2 border-dashed border-[#1a1a1a]/25 pt-4">
            <div className="flex items-center justify-between">
              <label className="font-body text-sm font-bold">💭 深度思考模式</label>
              <div className="doodle-soft flex gap-1 bg-white p-1">
                {(
                  [
                    [true, '开'],
                    [false, '关'],
                  ] as const
                ).map(([v, label]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => onToggleReasoner(v)}
                    className={`rounded-full px-3 py-0.5 font-body text-xs font-extrabold transition-colors ${
                      reasonerEnabled === v ? 'bg-[#d6c4f5] border-2 border-[#1a1a1a]' : 'hover:bg-[#f5f2e9]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <p className="font-body text-xs leading-relaxed text-[#1a1a1a]/60">
              开启后使用 deepseek-reasoner：更慢但逻辑更强，适合学习 / 推理问题；回复会带「💭
              深度思考」角标。本地演示模式不受此开关影响。
            </p>
          </div>

          {/* 个性化记忆 */}
          <div className="space-y-2 border-t-2 border-dashed border-[#1a1a1a]/25 pt-4">
            <div className="flex items-center justify-between">
              <label className="font-body text-sm font-bold">🧠 个性化记忆</label>
              <div className="doodle-soft flex gap-1 bg-white p-1">
                {(
                  [
                    [true, '开'],
                    [false, '关'],
                  ] as const
                ).map(([v, label]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => onToggleMemory(v)}
                    className={`rounded-full px-3 py-0.5 font-body text-xs font-extrabold transition-colors ${
                      memoryEnabled === v ? 'bg-[#dbefff] border-2 border-[#1a1a1a]' : 'hover:bg-[#f5f2e9]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <p className="font-body text-xs leading-relaxed text-[#1a1a1a]/60">
              开启后，你的勋章、历程、待办等本地数据会随对话发送给 DeepSeek
              用于个性化回答；这些数据仅存储于本机浏览器，清除浏览器数据即删除。
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-1">
            <Button
              variant="ghost"
              onClick={() => {
                setDraft('')
                onSave('')
                setSearchDraft('')
                onSaveSearch(provider, '')
                setOpen(false)
              }}
              className="font-body font-bold hover:bg-[#ffe0e8]"
            >
              全部清除
            </Button>
            <Button
              onClick={() => {
                onSave(draft.trim())
                onSaveSearch(provider, searchDraft.trim())
                setOpen(false)
              }}
              className="doodle-pill border-[3px] border-[#1a1a1a] bg-[#fff3c4] font-body font-extrabold text-[#1a1a1a] shadow-none hover:bg-[#ffe89a]"
            >
              保存
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
