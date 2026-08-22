import { MedalBadge, StationIcon } from '@/components/doodle/badges'
import { MEDALS, type UnlockRecord } from '@/lib/achievements'

/** 解锁庆祝 toast：顶部弹入的手绘卡片 */
export default function UnlockToast({ records }: { records: UnlockRecord[] }) {
  if (records.length === 0) return null
  return (
    <div className="pointer-events-none fixed left-1/2 top-5 z-[60] flex -translate-x-1/2 flex-col items-center gap-2">
      {records.map((r) => {
        const medal = r.type === 'medal' ? MEDALS.find((m) => m.name === r.name) : undefined
        return (
          <div
            key={r.id}
            className="toast-in doodle flex items-center gap-3 bg-[#fdfcf8] py-2.5 pl-4 pr-6"
          >
            {r.type === 'medal' && medal ? (
              <MedalBadge medal={medal} locked={false} size={46} />
            ) : r.type === 'reward' ? (
              <span className="doodle-circle flex h-12 w-12 items-center justify-center bg-[#fff3c4] text-2xl">
                🎁
              </span>
            ) : (
              <StationIcon unlocked size={52} />
            )}
            <div>
              <div className="font-hand text-2xl leading-none">
                {r.type === 'reward'
                  ? `🎁 新奖励解锁：${r.name}！`
                  : `解锁${r.type === 'medal' ? '勋章' : '驿站'}「${r.name}」！`}
              </div>
              <div className="font-body mt-0.5 text-xs font-bold text-[#1a1a1a]/60">{r.desc}</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
