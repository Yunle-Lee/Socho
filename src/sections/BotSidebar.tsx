import { DoodleAvatar } from '@/components/doodle/DoodleAvatar'
import AddBotDialog from '@/sections/AddBotDialog'
import type { AvatarKind, Bot } from '@/types'

interface RewardAvatarOption {
  kind: AvatarKind
  name: string
  locked: boolean
  hint: string
}

interface Props {
  bots: Bot[]
  activeBotId: string
  onSelect: (id: string) => void
  onCreateBot: (bot: Bot) => void
  /** 驿站奖励头像（透传给新建 Bot 弹窗） */
  avatarRewards?: RewardAvatarOption[]
}

const CARD_BG = ['#ffffff', '#fdfcf8', '#ffffff', '#fdfcf8']

export default function BotSidebar({ bots, activeBotId, onSelect, onCreateBot, avatarRewards }: Props) {
  return (
    <aside className="doodle-alt flex h-full flex-col gap-3 bg-white/60 p-3">
      <div className="font-hand px-1 pt-1 text-center text-2xl">Bots</div>

      <div className="flex flex-1 flex-col gap-3 overflow-y-auto chat-scroll pr-1">
        {bots.map((bot, i) => {
          const active = bot.id === activeBotId
          return (
            <button
              key={bot.id}
              type="button"
              onClick={() => onSelect(bot.id)}
              className={`bot-card doodle-soft flex w-full items-center gap-3 p-3 text-left ${
                active ? 'bg-[#fff3c4] shadow-[5px_5px_0_#1a1a1a]' : ''
              }`}
              style={{ backgroundColor: active ? undefined : CARD_BG[i % CARD_BG.length] }}
            >
              <span className="doodle-circle flex h-14 w-14 shrink-0 items-center justify-center bg-white">
                <DoodleAvatar kind={bot.avatar} size={40} />
              </span>
              <span className="min-w-0">
                <span className="font-hand block truncate text-xl leading-tight">{bot.name}</span>
                <span className="font-body block truncate text-xs font-semibold text-[#1a1a1a]/60">
                  {bot.intro}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      <AddBotDialog onCreate={onCreateBot} avatarRewards={avatarRewards} />
    </aside>
  )
}
