/**
 * 驿站奖励：丝绸之路里程碑 ↔ 收集系统。
 *
 * 8 个里程里程碑（与 achievements.ts 的 STATIONS 一一对应，miles 字面值保持一致）
 * 交替发放两类奖励：3D 动物皮肤（换色主题）/ Bot 涂鸦头像（新造型）。
 * 解锁判定：对应驿站已解锁（unlockedStations[stationId] 存在）。
 */

import type { AvatarKind } from '@/types'

export type RewardType = 'skin' | 'avatar'

export interface RewardDef {
  id: string
  type: RewardType
  name: string
  /** 对应驿站 id（解锁条件） */
  stationId: string
  /** 对应驿站名 + 里程（展示用） */
  stationName: string
  miles: number
  /** type=skin：3D 动物主题色 */
  color?: number
  /** type=avatar：新头像造型 */
  avatarKind?: AvatarKind
  desc: string
}

export const REWARDS: RewardDef[] = [
  {
    id: 'skin-cream', type: 'skin', name: '奶油粉皮肤',
    stationId: 'changan', stationName: '长安', miles: 0, color: 0xffd9e8,
    desc: '像打翻的草莓奶油，软乎乎的出发礼',
  },
  {
    id: 'avatar-cat', type: 'avatar', name: '猫咪脸头像',
    stationId: 'yumen', stationName: '玉门关', miles: 100, avatarKind: 'cat',
    desc: '出了玉门关，学一声大漠猫叫',
  },
  {
    id: 'skin-mint', type: 'skin', name: '薄荷绿皮肤',
    stationId: 'dunhuang', stationName: '敦煌', miles: 250, color: 0x9fe8c9,
    desc: '壁画石绿研成的清凉薄荷色',
  },
  {
    id: 'avatar-robot', type: 'avatar', name: '机器人脸头像',
    stationId: 'loulan', stationName: '楼兰', miles: 450, avatarKind: 'robot',
    desc: '沉睡古城里挖出的未来造物',
  },
  {
    id: 'skin-gold', type: 'skin', name: '金箔金皮肤',
    stationId: 'kashgar', stationName: '喀什', miles: 700, color: 0xf0b429,
    desc: '巴扎集市上最闪亮的那匹小骆驼',
  },
  {
    id: 'avatar-ghost', type: 'avatar', name: '幽灵脸头像',
    stationId: 'samarkand', stationName: '撒马尔罕', miles: 1000, avatarKind: 'ghost',
    desc: '蓝色穹顶下飘过的友好小幽灵',
  },
  {
    id: 'skin-starlight', type: 'skin', name: '星空紫皮肤',
    stationId: 'baghdad', stationName: '巴格达', miles: 1400, color: 0x8b7bd8,
    desc: '智慧宫学者观星时染上的夜色',
  },
  {
    id: 'avatar-crown', type: 'avatar', name: '皇冠脸头像',
    stationId: 'rome', stationName: '罗马', miles: 2000, avatarKind: 'crown',
    desc: '走完万里丝路的加冕之礼',
  },
]

export const SKIN_REWARDS = REWARDS.filter((r) => r.type === 'skin')
export const AVATAR_REWARDS = REWARDS.filter((r) => r.type === 'avatar')

export function rewardForStation(stationId: string): RewardDef | undefined {
  return REWARDS.find((r) => r.stationId === stationId)
}

/** 已解锁的奖励（按已解锁驿站判定） */
export function unlockedRewards(unlockedStations: Record<string, number>): RewardDef[] {
  return REWARDS.filter((r) => unlockedStations[r.stationId] !== undefined)
}

/** 下一个待解锁奖励（按里程排序的第一个未解锁） */
export function nextLockedReward(unlockedStations: Record<string, number>): RewardDef | undefined {
  return [...REWARDS]
    .sort((a, b) => a.miles - b.miles)
    .find((r) => unlockedStations[r.stationId] === undefined)
}

/** 已解锁的头像造型（基础 5 款之外） */
export function unlockedAvatarKinds(unlockedStations: Record<string, number>): AvatarKind[] {
  return AVATAR_REWARDS.filter((r) => unlockedStations[r.stationId] !== undefined)
    .map((r) => r.avatarKind!)
}
