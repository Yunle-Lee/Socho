import { useState } from 'react'
import { Plus } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { DoodleAvatar } from '@/components/doodle/DoodleAvatar'
import type { AvatarKind, Bot } from '@/types'

const AVATAR_CHOICES: Array<{ kind: AvatarKind; label: string }> = [
  { kind: 'square', label: '方框脸' },
  { kind: 'heart', label: '爱心脸' },
  { kind: 'flower', label: '花朵脸' },
  { kind: 'circle', label: '圆形脸' },
  { kind: 'star', label: '星星脸' },
]

/** 自建 Bot 人设模板：与内置 Bot 同款框架（角色 → 说话规则 → 示例） */
const PROMPT_TEMPLATE = `你是【角色名】，一句话人设（比如：一位毒舌但心软的评委）。

【说话规则】
- 像微信聊天一样说话：短句、口语化，多用语气词和 emoji
- 默认一次只说 1-3 句，别长篇大论
- 严禁说"作为 AI"，你就是这个角色本人
- 不说教、不主动列清单，除非用户明确要

【示例】
用户：今天好累
你：（用角色口吻回一句）

用户：给我点建议
你：（用角色口吻回一两句）`

interface RewardAvatarOption {
  kind: AvatarKind
  name: string
  locked: boolean
  /** 锁定时的解锁条件提示 */
  hint: string
}

interface Props {
  onCreate: (bot: Bot) => void
  /** 驿站奖励头像（未解锁的灰显 + 条件提示） */
  avatarRewards?: RewardAvatarOption[]
}

export default function AddBotDialog({ onCreate, avatarRewards = [] }: Props) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [intro, setIntro] = useState('')
  const [avatar, setAvatar] = useState<AvatarKind>('star')
  const [systemPrompt, setSystemPrompt] = useState(PROMPT_TEMPLATE)

  const canSave = name.trim().length > 0 && systemPrompt.trim().length > 0

  const reset = () => {
    setName('')
    setIntro('')
    setAvatar('star')
    setSystemPrompt(PROMPT_TEMPLATE)
  }

  const handleCreate = () => {
    if (!canSave) return
    onCreate({
      id: `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      intro: intro.trim() || '自定义 Bot',
      avatar,
      systemPrompt: systemPrompt.trim(),
    })
    reset()
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          title="新建 Bot"
          className="doodle wiggle flex w-full items-center justify-center gap-2 bg-[#fff3c4] py-3 font-hand text-2xl text-[#1a1a1a]"
        >
          <Plus className="h-6 w-6" strokeWidth={3} />
          新 Bot
        </button>
      </DialogTrigger>
      <DialogContent className="doodle-alt border-[3px] border-[#1a1a1a] bg-[#fdfcf8] shadow-none sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-hand text-3xl">✨ 捏一个新 Bot</DialogTitle>
          <DialogDescription className="font-body text-sm text-[#1a1a1a]/70">
            给它起个名字、选张涂鸦脸，再写一段「人设」（system prompt）。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-body text-sm font-bold">名字</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="如：毒舌评委"
                maxLength={12}
                className="doodle-soft border-[3px] border-[#1a1a1a] bg-white font-body shadow-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-body text-sm font-bold">一句话简介</label>
              <Input
                value={intro}
                onChange={(e) => setIntro(e.target.value)}
                placeholder="如：专挑毛病的评委"
                maxLength={20}
                className="doodle-soft border-[3px] border-[#1a1a1a] bg-white font-body shadow-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-body text-sm font-bold">涂鸦头像</label>
            <div className="flex gap-2">
              {AVATAR_CHOICES.map(({ kind, label }) => (
                <button
                  key={kind}
                  type="button"
                  title={label}
                  onClick={() => setAvatar(kind)}
                  className={`doodle-circle wiggle flex h-14 w-14 items-center justify-center transition-colors ${
                    avatar === kind ? 'bg-[#ffe0e8] ring-2 ring-[#1a1a1a] ring-offset-2' : 'bg-white'
                  }`}
                >
                  <DoodleAvatar kind={kind} size={38} />
                </button>
              ))}
              {/* 驿站奖励头像：未解锁灰显 + 里程条件 */}
              {avatarRewards.map((r) => (
                <button
                  key={r.kind}
                  type="button"
                  title={r.locked ? `🔒 ${r.hint}` : `🎁 ${r.name}`}
                  disabled={r.locked}
                  onClick={() => setAvatar(r.kind)}
                  className={`doodle-circle flex h-14 w-14 items-center justify-center transition-colors ${
                    r.locked
                      ? 'cursor-not-allowed bg-[#f5f3ec] opacity-50 grayscale'
                      : `wiggle ${avatar === r.kind ? 'bg-[#ffe0e8] ring-2 ring-[#1a1a1a] ring-offset-2' : 'bg-[#fff8dd]'}`
                  }`}
                >
                  <DoodleAvatar kind={r.kind} size={38} />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-body text-sm font-bold">人设（system prompt）</label>
            <Textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder="例如：你是一位毒舌但专业的评委，点评犀利、一针见血，但结尾总会给一点鼓励。"
              rows={4}
              className="doodle-soft resize-none border-[3px] border-[#1a1a1a] bg-white font-body shadow-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a]"
            />
          </div>

          <div className="flex justify-end pt-1">
            <Button
              onClick={handleCreate}
              disabled={!canSave}
              className="doodle-pill border-[3px] border-[#1a1a1a] bg-[#dbefff] font-body font-extrabold text-[#1a1a1a] shadow-none hover:bg-[#bfe4ff] disabled:opacity-50"
            >
              创建 Bot
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
