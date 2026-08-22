import { useEffect, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { DoodleAvatar } from '@/components/doodle/DoodleAvatar'
import type { BgMode } from '@/lib/storage'
import type { AvatarKind, Profile } from '@/types'

const KINDS: AvatarKind[] = ['square', 'heart', 'flower', 'circle', 'star']
const COLORS = ['#fff3c4', '#dbefff', '#ffe0e8', '#b8e6b0', '#d6c4f5', '#ffd66e']

interface RewardAvatarOption {
  kind: AvatarKind
  name: string
  locked: boolean
  hint: string
}

interface Props {
  profile: Profile | null
  open: boolean
  onClose: () => void
  onSave: (p: Profile) => void
  bgMode: BgMode
  onBgModeChange: (m: BgMode) => void
  /** 驿站奖励头像（未解锁的灰显 + 条件提示） */
  avatarRewards?: RewardAvatarOption[]
}

/** 个人账号弹窗：首次使用为欢迎卡，之后可编辑昵称/头像/签名 */
export default function ProfileDialog({ profile, open, onClose, onSave, bgMode, onBgModeChange, avatarRewards = [] }: Props) {
  const welcome = !profile
  const [nickname, setNickname] = useState('')
  const [signature, setSignature] = useState('')
  const [avatarStyle, setAvatarStyle] = useState<AvatarKind>('circle')
  const [avatarColor, setAvatarColor] = useState(COLORS[1])

  useEffect(() => {
    if (open) {
      setNickname(profile?.nickname ?? '')
      setSignature(profile?.signature ?? '')
      setAvatarStyle(profile?.avatarStyle ?? 'circle')
      setAvatarColor(profile?.avatarColor ?? COLORS[1])
    }
  }, [open, profile])

  const canSave = nickname.trim().length > 0

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="doodle border-[3px] border-[#1a1a1a] bg-[#fdfcf8] shadow-none sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-hand text-3xl">
            {welcome ? '🎉 欢迎来到 Socho！' : '✏️ 我的名片'}
          </DialogTitle>
          <DialogDescription className="font-body text-sm text-[#1a1a1a]/70">
            {welcome
              ? '先捏一个你自己吧～昵称会出现在今日历程和分享卡上。'
              : '改改昵称、换张涂鸦脸，或者更新签名。'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          {/* 预览 */}
          <div className="flex items-center gap-3">
            <span className="doodle-circle flex h-16 w-16 items-center justify-center bg-white">
              <DoodleAvatar kind={avatarStyle} color={avatarColor} size={46} />
            </span>
            <div>
              <div className="font-hand text-2xl leading-none">{nickname || '你的名字'}</div>
              <div className="font-body mt-1 text-xs font-semibold text-[#1a1a1a]/50">
                {signature || '写一句签名吧…'}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-body text-sm font-bold">涂鸦头像</label>
            <div className="flex gap-2">
              {KINDS.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setAvatarStyle(k)}
                  className={`doodle-circle wiggle flex h-12 w-12 items-center justify-center ${
                    avatarStyle === k ? 'bg-[#ffe0e8] ring-2 ring-[#1a1a1a] ring-offset-2' : 'bg-white'
                  }`}
                >
                  <DoodleAvatar kind={k} color={avatarColor} size={34} />
                </button>
              ))}
              {/* 驿站奖励头像：未解锁灰显 + 里程条件 */}
              {avatarRewards.map((r) => (
                <button
                  key={r.kind}
                  type="button"
                  title={r.locked ? `🔒 ${r.hint}` : `🎁 ${r.name}`}
                  disabled={r.locked}
                  onClick={() => setAvatarStyle(r.kind)}
                  className={`doodle-circle flex h-12 w-12 items-center justify-center ${
                    r.locked
                      ? 'cursor-not-allowed bg-[#f5f3ec] opacity-50 grayscale'
                      : `wiggle ${avatarStyle === r.kind ? 'bg-[#ffe0e8] ring-2 ring-[#1a1a1a] ring-offset-2' : 'bg-[#fff8dd]'}`
                  }`}
                >
                  <DoodleAvatar kind={r.kind} color={avatarColor} size={34} />
                </button>
              ))}
            </div>
            <div className="flex gap-2 pt-1.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  title={c}
                  onClick={() => setAvatarColor(c)}
                  className={`h-7 w-7 rounded-full border-[3px] border-[#1a1a1a] transition-transform hover:scale-110 ${
                    avatarColor === c ? 'ring-2 ring-[#1a1a1a] ring-offset-2' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-body text-sm font-bold">昵称</label>
            <Input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="如：小明"
              maxLength={12}
              className="doodle-soft border-[3px] border-[#1a1a1a] bg-white font-body shadow-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-body text-sm font-bold">签名（可选）</label>
            <Input
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
              placeholder="如：慢慢走，欣赏啊"
              maxLength={24}
              className="doodle-soft border-[3px] border-[#1a1a1a] bg-white font-body shadow-none focus-visible:ring-2 focus-visible:ring-[#1a1a1a]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-body text-sm font-bold">页面背景</label>
            <div className="flex gap-2">
              {(
                [
                  ['candy', '🍬 糖果乐园'],
                  ['paper', '📄 纯纸白'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onBgModeChange(mode)}
                  className={`doodle-pill flex-1 px-3 py-2 font-body text-sm font-extrabold transition-colors ${
                    bgMode === mode ? 'bg-[#dbefff] ring-2 ring-[#1a1a1a] ring-offset-2' : 'bg-white hover:bg-[#f5f2e9]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              disabled={!canSave}
              onClick={() => {
                onSave({
                  nickname: nickname.trim(),
                  signature: signature.trim(),
                  avatarStyle,
                  avatarColor,
                  createdAt: profile?.createdAt ?? Date.now(),
                })
                onClose()
              }}
              className="doodle-pill wiggle bg-[#fff3c4] px-5 py-2 font-body text-sm font-extrabold disabled:opacity-40"
            >
              {welcome ? '出发！' : '保存'}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
