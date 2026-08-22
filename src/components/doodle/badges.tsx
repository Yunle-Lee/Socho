import type { MedalDef, MedalVariant } from '@/lib/achievements'

const INK = '#1a1a1a'
const LOCKED_FILL = '#e9e7e0'

/* ---------------- 勋章徽章（多层涂鸦 SVG） ---------------- */

interface MedalBadgeProps {
  medal: MedalDef
  locked: boolean
  size?: number
}

/** 徽章底形状路径（viewBox 80x96，形状区中心约 40,58） */
function ShapePath({
  variant,
  fill,
  locked,
}: {
  variant: MedalVariant
  fill: string
  locked: boolean
}) {
  const common = {
    fill,
    stroke: INK,
    strokeWidth: 3.2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    strokeDasharray: locked ? '1 7' : undefined,
  }
  switch (variant) {
    case 'circle':
      return (
        <path
          d="M40 30 C 56 30, 68 42, 68 58 C 68 74, 57 86, 39 86 C 22 86, 12 74, 12 58 C 12 43, 24 31, 40 30 Z"
          {...common}
        />
      )
    case 'star':
      return (
        <path
          d="M40 28 L48 47 L68 48 L53 61 L58 82 L40 70 L22 82 L27 61 L12 48 L32 47 Z"
          {...common}
        />
      )
    case 'shield':
      return (
        <path
          d="M40 28 C 49 33, 58 34, 66 34 C 67 54, 62 73, 40 87 C 18 73, 13 54, 14 34 C 22 34, 31 33, 40 28 Z"
          {...common}
        />
      )
    case 'flower':
      return (
        <g>
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx="40"
              cy="40"
              rx="9"
              ry="13"
              transform={`rotate(${deg} 40 58) translate(0 0)`}
              fill={fill}
              stroke={INK}
              strokeWidth="3"
              strokeDasharray={locked ? '1 6' : undefined}
            />
          ))}
          <circle cx="40" cy="58" r="15" {...common} />
        </g>
      )
    case 'drop':
      return (
        <path
          d="M40 26 C 50 40, 62 50, 62 63 C 62 77, 52 87, 40 87 C 28 87, 18 77, 18 63 C 18 50, 30 40, 40 26 Z"
          {...common}
        />
      )
    case 'hex':
      return (
        <path
          d="M40 29 L63 42 L64 68 L40 86 L16 68 L17 42 Z"
          {...common}
        />
      )
  }
}

/**
 * 手绘涂鸦勋章：绶带 + 徽章底（圆/星/盾/花/水滴/六边）+ 主体图案 + 高光纹理。
 * 稀有度装饰：稀有=星芒，史诗=双层绶带，传说=皇冠+光芒；未解锁=灰线稿+🔒（剪影可辨）。
 */
export function MedalBadge({ medal, locked, size = 64 }: MedalBadgeProps) {
  const { variant, color, ribbon, rarity, emoji } = medal
  const fill = locked ? LOCKED_FILL : color
  const ribbonFill = locked ? LOCKED_FILL : ribbon
  const emojiY = variant === 'shield' ? 56 : variant === 'star' ? 60 : 60

  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 80 96" fill="none">
      {/* 绶带（史诗双层） */}
      {rarity === 'epic' && !locked && (
        <g opacity="0.85">
          <path d="M34 26 L18 4 L27 2 L40 22 Z" fill="#ffffff" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M46 26 L62 4 L53 2 L40 22 Z" fill="#ffffff" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        </g>
      )}
      <path d="M36 28 L22 6 L32 4 L42 24 Z" fill={ribbonFill} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" strokeDasharray={locked ? '1 6' : undefined} />
      <path d="M44 28 L58 6 L48 4 L38 24 Z" fill={ribbonFill} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" strokeDasharray={locked ? '1 6' : undefined} />

      {/* 传说：皇冠 + 光芒 */}
      {rarity === 'legendary' && !locked && (
        <g>
          <path d="M28 14 L31 5 L36 11 L40 3 L44 11 L49 5 L52 14 Z" fill="#ffd66e" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M14 22 L18 27 M66 22 L62 27 M40 0 L40 2" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {/* 徽章底 */}
      <ShapePath variant={variant} fill={fill} locked={locked} />

      {/* 高光 + 纹理点缀 */}
      {!locked && (
        <g>
          <path d="M26 44 C 29 39, 35 36, 40 36" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" opacity="0.75" />
          <circle cx="57" cy="74" r="1.8" fill={INK} opacity="0.35" />
          <circle cx="61" cy="68" r="1.3" fill={INK} opacity="0.35" />
        </g>
      )}

      {/* 稀有：四角星芒 */}
      {rarity === 'rare' && !locked && (
        <g fill={INK}>
          <path d="M12 34 L13.6 38.4 L18 40 L13.6 41.6 L12 46 L10.4 41.6 L6 40 L10.4 38.4 Z" opacity="0.7" />
          <path d="M68 66 L69.2 69.4 L72.5 70.5 L69.2 71.6 L68 75 L66.8 71.6 L63.5 70.5 L66.8 69.4 Z" opacity="0.7" />
        </g>
      )}

      {/* 主体图案 */}
      <text
        x="40"
        y={emojiY}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={variant === 'star' ? 24 : 27}
        opacity={locked ? 0.4 : 1}
        style={locked ? { filter: 'grayscale(1)' } : undefined}
      >
        {emoji}
      </text>

      {locked && (
        <text x="62" y="84" textAnchor="middle" dominantBaseline="central" fontSize="15">
          🔒
        </text>
      )}
    </svg>
  )
}

/* ---------------- 驿站小房子 ---------------- */

export function StationIcon({
  unlocked,
  size = 56,
}: {
  unlocked: boolean
  size?: number
}) {
  const wall = unlocked ? '#ffd66e' : LOCKED_FILL
  const roof = unlocked ? '#ff9fb0' : LOCKED_FILL
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" style={{ cursor: 'pointer' }}>
      {/* 塔楼身体 */}
      <path
        d="M18 58 L18 26 C 24 23, 40 23, 46 26 L46 58 Z"
        fill={wall}
        stroke={INK}
        strokeWidth="3.5"
        strokeLinejoin="round"
        strokeDasharray={unlocked ? undefined : '1 6'}
      />
      {/* 屋顶 */}
      <path
        d="M13 27 L32 8 L51 27 Z"
        fill={roof}
        stroke={INK}
        strokeWidth="3.5"
        strokeLinejoin="round"
        strokeDasharray={unlocked ? undefined : '1 6'}
      />
      {/* 门 */}
      <path
        d="M28 58 L28 44 C 28 40, 36 40, 36 44 L36 58"
        fill={unlocked ? '#fdfcf8' : '#f5f3ec'}
        stroke={INK}
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* 小窗 */}
      <circle cx="32" cy="33" r="3.5" fill="#fdfcf8" stroke={INK} strokeWidth="2.5" />
      {!unlocked && (
        <text x="48" y="16" textAnchor="middle" fontSize="13">🔒</text>
      )}
    </svg>
  )
}

/* ---------------- 骆驼商队 ---------------- */

export function CamelIcon({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 60" fill="none">
      {/* 尾巴 */}
      <path d="M10 26 q-5 8 -2 14" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      {/* 身体 + 双峰 */}
      <path
        d="M12 30 C 12 22, 18 20, 22 22 C 24 14, 32 14, 34 22 C 36 14, 44 14, 46 22 C 51 20, 56 24, 56 31 L 56 38 C 44 42, 22 42, 13 38 Z"
        fill="#e8b471"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* 脖子 + 头 */}
      <path
        d="M54 30 C 58 22, 60 14, 64 11 C 67 9, 71 10, 71 14 C 71 17, 68 18, 66 18 L 62 31"
        fill="#e8b471"
        stroke={INK}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* 眼睛 */}
      <circle cx="66" cy="13.5" r="1.3" fill={INK} />
      {/* 驮包 */}
      <rect x="26" y="16" width="14" height="9" rx="3" fill="#ffe0e8" stroke={INK} strokeWidth="2.5" />
      {/* 腿 */}
      <path d="M18 39 L17 52 M27 40 L27 53 M42 40 L42 53 M51 39 L52 52" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

/* ---------------- 导航图标 ---------------- */

export function DoodleMedal({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M8.5 3 L12 8.5 L15.5 3" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M12 8 C 16 8, 19.5 11, 19.5 14.8 C 19.5 18.5, 16.2 21, 12 21 C 7.8 21, 4.5 18.5, 4.5 14.8 C 4.5 11, 8 8, 12 8 Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M12 12 L12.9 14.2 L15.3 14.4 L13.4 15.9 L14 18.2 L12 16.9 L10 18.2 L10.6 15.9 L8.7 14.4 L11.1 14.2 Z" fill="currentColor" />
    </svg>
  )
}

export function DoodleCamel({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M3 10 C 3 7.5, 5.5 7, 7 8 C 7.8 4.8, 11 4.8, 11.8 8 C 13.2 4.8, 16.4 5, 17 8.5 C 18.5 7.5, 19.5 5, 20.5 4.5 C 21.5 4, 22.5 4.8, 22.3 5.8 C 22.1 6.8, 21 7.2, 20.3 7.5 L 19.6 12"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M3 10 L3.4 13.5 C 8 15.5, 15 15.5, 19.6 12.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M6.5 14.5 L6 20 M10.5 15 L10.5 20.5 M15 15 L15 20.5 M18.5 13.5 L19 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
