import type { AvatarKind } from '@/types'

const INK = '#1a1a1a'

interface Props {
  kind: AvatarKind
  size?: number
  className?: string
  /** 自定义主色（默认各造型自带配色） */
  color?: string
}

/** 手绘涂鸦小脸：方框脸 / 爱心脸 / 花朵脸 / 圆形脸 / 星星脸 */
export function DoodleAvatar({ kind, size = 48, className, color }: Props) {
  const main = color
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-label={`${kind} avatar`}
    >
      {kind === 'square' && (
        <>
          {/* 歪歪扭扭的方框脸 */}
          <path
            d="M14 12 C 30 9, 46 11, 50 13 C 53 26, 52 40, 50 50 C 36 53, 22 53, 13 50 C 11 38, 12 24, 14 12 Z"
            stroke={INK}
            strokeWidth="3.5"
            strokeLinecap="round"
            fill={main ?? '#fff3c4'}
          />
          <path d="M24 26 q1 6 0 11" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M40 26 q-1 6 0 11" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}
      {kind === 'heart' && (
        <>
          {/* 爱心脸 */}
          <path
            d="M32 52 C 18 40, 10 31, 12 21 C 14 13, 24 11, 32 19 C 40 11, 50 13, 52 21 C 54 31, 46 40, 32 52 Z"
            stroke={INK}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={main ?? '#ffe0e8'}
          />
          <path d="M25 26 q1 5 0 9" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M39 26 q-1 5 0 9" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}
      {kind === 'flower' && (
        <>
          {/* 花朵脸：一圈花瓣 + 圆脸芯 */}
          <circle cx="32" cy="14" r="7" fill={main ?? '#fff3c4'} stroke={INK} strokeWidth="3" />
          <circle cx="48" cy="25" r="7" fill={main ?? '#fff3c4'} stroke={INK} strokeWidth="3" />
          <circle cx="45" cy="43" r="7" fill={main ?? '#fff3c4'} stroke={INK} strokeWidth="3" />
          <circle cx="19" cy="43" r="7" fill={main ?? '#fff3c4'} stroke={INK} strokeWidth="3" />
          <circle cx="16" cy="25" r="7" fill={main ?? '#fff3c4'} stroke={INK} strokeWidth="3" />
          <circle cx="32" cy="30" r="13" fill={main ?? '#dbefff'} stroke={INK} strokeWidth="3.5" />
          <path d="M27 28 q1 4 0 7" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M37 28 q-1 4 0 7" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {kind === 'circle' && (
        <>
          {/* 不完美的圆脸 */}
          <path
            d="M32 10 C 47 10, 55 19, 54 32 C 53 46, 45 54, 31 54 C 18 54, 10 45, 10 32 C 10 19, 19 11, 32 10 Z"
            stroke={INK}
            strokeWidth="3.5"
            strokeLinecap="round"
            fill={main ?? '#dbefff'}
          />
          <path d="M24 27 q1 5 0 10" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M40 27 q-1 5 0 10" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M26 42 q6 5 12 0" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {kind === 'star' && (
        <>
          {/* 星星脸 */}
          <path
            d="M32 8 L38 23 L54 24 L42 34 L46 50 L32 41 L18 50 L22 34 L10 24 L26 23 Z"
            stroke={INK}
            strokeWidth="3.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            fill={main ?? '#fff3c4'}
          />
          <path d="M27 27 q1 4 0 7" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M38 27 q-1 4 0 7" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {kind === 'cat' && (
        <>
          {/* 猫咪脸（驿站奖励）：圆头 + 尖耳朵 + 胡须 */}
          <path
            d="M14 22 L12 8 L24 15 M50 22 L52 8 L40 15"
            stroke={INK}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={main ?? '#ffe0e8'}
          />
          <path
            d="M32 14 C 47 14, 54 23, 53 34 C 52 47, 44 54, 31 54 C 19 54, 11 46, 10 34 C 10 23, 18 15, 32 14 Z"
            stroke={INK}
            strokeWidth="3.5"
            strokeLinecap="round"
            fill={main ?? '#ffe0e8'}
          />
          <path d="M24 29 q1 4 0 8" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M40 29 q-1 4 0 8" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M28 41 q4 4 8 0" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M6 36 L16 37 M7 42 L16 40 M58 36 L48 37 M57 42 L48 40" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {kind === 'robot' && (
        <>
          {/* 机器人脸（驿站奖励）：方脑袋 + 天线 + 圆眼 */}
          <path d="M32 12 L32 5" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <circle cx="32" cy="5" r="3" fill={main ?? '#dbefff'} stroke={INK} strokeWidth="2.6" />
          <rect
            x="12"
            y="14"
            width="40"
            height="38"
            rx="9"
            transform="rotate(-1.5 32 33)"
            stroke={INK}
            strokeWidth="3.5"
            fill={main ?? '#dbefff'}
          />
          <circle cx="24" cy="30" r="4.5" fill="#fff" stroke={INK} strokeWidth="3" />
          <circle cx="40" cy="30" r="4.5" fill="#fff" stroke={INK} strokeWidth="3" />
          <circle cx="24" cy="30" r="1.6" fill={INK} />
          <circle cx="40" cy="30" r="1.6" fill={INK} />
          <path d="M25 43 h14" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeDasharray="1 5" />
        </>
      )}
      {kind === 'ghost' && (
        <>
          {/* 幽灵脸（驿站奖励）：飘带下摆 */}
          <path
            d="M14 50 L14 26 C 14 14, 22 8, 32 8 C 42 8, 50 14, 50 26 L50 50 L44 45 L38 51 L32 45 L26 51 L20 45 Z"
            stroke={INK}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={main ?? '#f3efff'}
          />
          <circle cx="25" cy="28" r="2.6" fill={INK} />
          <circle cx="39" cy="28" r="2.6" fill={INK} />
          <ellipse cx="32" cy="37" rx="3.4" ry="4.4" stroke={INK} strokeWidth="3" fill="#fff" />
        </>
      )}
      {kind === 'crown' && (
        <>
          {/* 皇冠脸（驿站奖励）：圆脸 + 头顶皇冠 */}
          <path
            d="M20 16 L23 6 L29 12 L32 4 L35 12 L41 6 L44 16 Z"
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
            fill="#ffd66e"
          />
          <path
            d="M32 18 C 46 18, 54 26, 53 38 C 52 50, 44 56, 31 56 C 19 56, 11 49, 10 38 C 10 27, 19 19, 32 18 Z"
            stroke={INK}
            strokeWidth="3.5"
            strokeLinecap="round"
            fill={main ?? '#fff3c4'}
          />
          <path d="M24 33 q1 4 0 8" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M40 33 q-1 4 0 8" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M26 45 q6 5 12 0" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </svg>
  )
}

/** 涂鸦地球图标（联网开关用） */
export function DoodleGlobe({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M12 3 C 17 3, 21 7, 21 12 C 21 17, 17 21, 12 21 C 7 21, 3 17, 3 12 C 3 7, 7 3, 12 3 Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M3.5 12 C 8 11, 16 13, 20.5 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M12 3.5 C 14.5 6, 14.5 18, 12 20.5 C 9.5 18, 9.5 6, 12 3.5 Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** 涂鸦向上箭头（发送按钮用） */
export function DoodleArrowUp({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M12 20 L12 4.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M5.5 11 L12 4 L18.5 11" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** 涂鸦对话气泡图标（会话历史入口） */
export function DoodleChat({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M4 5 C 10 3.5, 16 4, 20 5.5 C 21 9, 20.5 12, 19.5 14.5 C 15 16, 11 16, 8.5 15.5 L 5 19 L 5.8 14.8 C 4.5 13.5, 3.8 9, 4 5 Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M8.5 9.5 q0.5 1.5 0 2.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M12.5 9.3 q0.5 1.5 0 2.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M16.3 9.5 q0.5 1.5 0 2.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

/** 涂鸦书本图标（题库管理入口） */
export function DoodleBook({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M5 4.5 C 8 3.8, 10.5 4.2, 12 5.5 C 13.5 4.2, 16 3.8, 19 4.5 C 19.5 9, 19.5 14, 19 18.5 C 16 17.8, 13.5 18.2, 12 19.5 C 10.5 18.2, 8 17.8, 5 18.5 C 4.5 14, 4.5 9, 5 4.5 Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M12 5.5 C 12 10, 12 15, 12 19.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M7.5 8 q1.8 -0.5 3 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M13.5 8 q1.8 -0.5 3 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

/** 涂鸦回形针图标（附件入口） */
export function DoodleClip({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M8 12.5 L15.5 5.5 C 17 4.2, 19.5 5.8, 18.6 7.8 C 18.3 8.6, 17.6 9.2, 17 9.9 L 10.5 16.8 C 8.9 18.5, 6.2 17.4, 6.2 15.2 C 6.2 14.3, 6.7 13.5, 7.3 12.9 L 13 7.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** 涂鸦麦克风图标（语音输入） */
export function DoodleMic({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M12 3 C 14 3, 15.3 4.4, 15.3 6.5 L 15.3 11 C 15.3 13.1, 14 14.5, 12 14.5 C 10 14.5, 8.7 13.1, 8.7 11 L 8.7 6.5 C 8.7 4.4, 10 3, 12 3 Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M6 10.5 C 6.2 14.5, 8.6 17, 12 17 C 15.4 17, 17.8 14.5, 18 10.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M12 17 L12 20.3 M8.8 20.5 L15.2 20.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

/** 涂鸦小喇叭图标（朗读） */
export function DoodleSpeaker({
  size = 18,
  active = false,
  className,
}: {
  size?: number
  active?: boolean
  className?: string
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M4 9.5 L8.2 9.5 L13.5 5 L13.5 19 L8.2 14.5 L4 14.5 Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.25 : 0}
      />
      {active ? (
        <>
          <path d="M16 9.5 q2.5 2.5 0 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M18.3 7 q4 5 0 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <path d="M16.5 9.5 q2 2.5 0 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  )
}

/** 涂鸦对勾图标（待办入口） */
export function DoodleCheck({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <rect
        x="3.5"
        y="3.5"
        width="17"
        height="17"
        rx="5"
        stroke="currentColor"
        strokeWidth="2.2"
        transform="rotate(-2 12 12)"
      />
      <path
        d="M7.5 12.5 L10.8 15.8 L16.8 8.5"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** 涂鸦文件夹图标（资料包卡片用） */
export function DoodleFolder({ size = 26, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M3.5 7 C 3.3 5.5, 4.3 4.5, 6 4.5 L 9.5 4.5 L 11.5 6.8 L 18.5 6.8 C 20 6.8, 20.8 7.6, 20.7 9 L 20.3 17.5 C 20.2 19, 19.3 19.7, 17.8 19.7 L 6 19.7 C 4.4 19.7, 3.5 18.9, 3.4 17.4 Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#fff3c4"
      />
    </svg>
  )
}
