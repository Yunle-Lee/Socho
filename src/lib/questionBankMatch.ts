import { QUESTION_BANK, type QAItem } from '@/data/questionBank'

/** 合并内置题库与用户自建条目（内置标记 builtin，不可删除） */
export function mergeQuestionBank(custom: QAItem[]): QAItem[] {
  return [
    ...QUESTION_BANK.map((q) => ({ ...q, builtin: true as const })),
    ...custom,
  ]
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/\s+/g, '')
}

/**
 * 题库模糊匹配：消息中包含任一关键词即命中。
 * 传入合并后的动态题库（内置 + 用户自建）；缺省只用内置题库。
 * 返回命中的题库条目，未命中返回 null。
 */
export function matchQuestionBank(
  message: string,
  items: QAItem[] = QUESTION_BANK,
): QAItem | null {
  const msg = normalize(message)
  if (!msg) return null

  let best: QAItem | null = null
  let bestScore = 0

  for (const item of items) {
    let score = 0
    for (const kw of item.keywords) {
      const k = normalize(kw)
      if (k && msg.includes(k)) score += k.length // 长关键词权重更高
    }
    if (score > bestScore) {
      bestScore = score
      best = item
    }
  }
  return best
}
