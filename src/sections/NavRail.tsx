import { DoodleAvatar, DoodleBook, DoodleChat, DoodleCheck } from '@/components/doodle/DoodleAvatar'
import { DoodleCamel, DoodleMedal } from '@/components/doodle/badges'
import type { Profile } from '@/types'

export type NavPanel = 'none' | 'history' | 'bank' | 'medals' | 'silkroad' | 'todos'

interface Props {
  active: NavPanel
  onToggle: (panel: NavPanel) => void
  profile: Profile | null
  onProfileClick: () => void
}

const ITEMS: Array<{ panel: Exclude<NavPanel, 'none'>; label: string }> = [
  { panel: 'history', label: '会话历史' },
  { panel: 'todos', label: '待办清单' },
  { panel: 'bank', label: '题库管理' },
  { panel: 'medals', label: '勋章墙' },
  { panel: 'silkroad', label: '今日丝路' },
]

/** 左侧窄边导航栏：顶部账号 + 装订虚线 + 竖排涂鸦图标 */
export default function NavRail({ active, onToggle, profile, onProfileClick }: Props) {
  return (
    <nav className="doodle relative z-30 mr-2 flex h-full w-[60px] shrink-0 flex-col items-center gap-3 bg-white/70 py-4">
      {/* 装订虚线装饰 */}
      <div className="binding-line absolute bottom-3 left-2 top-3 w-[3px]" aria-hidden />

      {/* 账号入口 */}
      <button
        type="button"
        title={profile ? `${profile.nickname}（点击编辑名片）` : '设置我的名片'}
        aria-label="我的名片"
        onClick={onProfileClick}
        className="bot-card doodle-circle flex h-11 w-11 items-center justify-center bg-white"
      >
        {profile ? (
          <DoodleAvatar kind={profile.avatarStyle} color={profile.avatarColor} size={30} />
        ) : (
          <span className="text-lg">😊</span>
        )}
      </button>

      <div className="my-1 h-[3px] w-8 rounded-full bg-[#1a1a1a]/15" />

      {ITEMS.map(({ panel, label }) => {
        const on = active === panel
        return (
          <button
            key={panel}
            type="button"
            title={label}
            aria-label={label}
            onClick={() => onToggle(on ? 'none' : panel)}
            className={`bot-card doodle-circle flex h-11 w-11 items-center justify-center text-[#1a1a1a] transition-colors ${
              on ? 'bg-[#fff3c4] shadow-[4px_4px_0_#1a1a1a]' : 'bg-white'
            }`}
          >
            {panel === 'history' && <DoodleChat size={22} />}
            {panel === 'todos' && <DoodleCheck size={22} />}
            {panel === 'bank' && <DoodleBook size={22} />}
            {panel === 'medals' && <DoodleMedal size={22} />}
            {panel === 'silkroad' && <DoodleCamel size={22} />}
          </button>
        )
      })}
    </nav>
  )
}
