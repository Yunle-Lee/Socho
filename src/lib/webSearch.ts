import type { SearchProvider, SearchSource } from '@/types'

/**
 * 联网检索（可插拔，多提供商）。
 *
 * - Tavily：POST https://api.tavily.com/search，body 含 api_key/query/max_results，
 *   官方支持浏览器直接调用（CORS 放行）。
 * - 博查 Bocha：POST https://api.bochaai.com/v1/web-search，Bearer 鉴权。
 *   ⚠️ 注意：Bocha 接口未明确放行浏览器跨域，若浏览器报 CORS 错误，
 *   需要自行加一层代理转发；此处会捕获失败并优雅回退到演示来源。
 *
 * 未配置 Key、provider 为 none、或请求失败时：回退到本地演示来源
 * （返回 demo: true，UI 会标注「演示数据」）。
 *
 * 以后要换 / 加搜索引擎，只需在下面新增一个 provider 分支即可，
 * 对外签名保持不变。
 */

export interface SearchOutcome {
  sources: SearchSource[]
  /** true = 演示来源（未配置或请求失败回退） */
  demo: boolean
}

export async function searchWeb(
  query: string,
  provider: SearchProvider,
  apiKey: string,
): Promise<SearchOutcome> {
  const key = apiKey.trim()
  if (provider === 'none' || !key) {
    return mockSearch(query)
  }
  try {
    if (provider === 'tavily') {
      const sources = await tavilySearch(query, key)
      return { sources, demo: false }
    }
    if (provider === 'bocha') {
      const sources = await bochaSearch(query, key)
      return { sources, demo: false }
    }
  } catch (err) {
    console.warn('[Socho] 联网检索失败，回退演示来源：', err)
  }
  return mockSearch(query)
}

/* ---------------- Tavily ---------------- */

async function tavilySearch(query: string, apiKey: string): Promise<SearchSource[]> {
  const res = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: apiKey, query, max_results: 5 }),
  })
  if (!res.ok) throw new Error(`Tavily HTTP ${res.status}`)
  const data = (await res.json()) as {
    results?: Array<{ title?: string; url?: string; content?: string }>
  }
  const list = (data.results ?? [])
    .filter((r) => r.title && r.url)
    .slice(0, 5)
    .map((r) => ({
      title: r.title!,
      url: r.url!,
      snippet: (r.content ?? '').slice(0, 140),
    }))
  if (list.length === 0) throw new Error('Tavily 返回空结果')
  return list
}

/* ---------------- 博查 Bocha ---------------- */

async function bochaSearch(query: string, apiKey: string): Promise<SearchSource[]> {
  // 注意：Bocha 的 CORS 策略未公开承诺支持浏览器直连；
  // 若跨域失败，会被上层 catch 捕获并回退到演示来源。
  const res = await fetch('https://api.bochaai.com/v1/web-search', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ query, count: 5 }),
  })
  if (!res.ok) throw new Error(`Bocha HTTP ${res.status}`)
  const data = (await res.json()) as {
    data?: { webPages?: { value?: Array<{ name?: string; url?: string; snippet?: string }> } }
  }
  const list = (data.data?.webPages?.value ?? [])
    .filter((r) => r.name && r.url)
    .slice(0, 5)
    .map((r) => ({
      title: r.name!,
      url: r.url!,
      snippet: (r.snippet ?? '').slice(0, 140),
    }))
  if (list.length === 0) throw new Error('Bocha 返回空结果')
  return list
}

/* ---------------- 演示回退 ---------------- */

const SAMPLE_SOURCES: Array<Omit<SearchSource, 'snippet'>> = [
  { title: '维基百科 · 相关条目', url: 'https://zh.wikipedia.org' },
  { title: '知乎 · 高赞讨论', url: 'https://www.zhihu.com' },
  { title: '官方文档 / 权威站点', url: 'https://developer.mozilla.org' },
]

function mockSearch(query: string): Promise<SearchOutcome> {
  const q = query.slice(0, 24)
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        demo: true,
        sources: SAMPLE_SOURCES.map((s, i) => ({
          ...s,
          snippet: `与“${q}”相关的示例检索摘要 #${i + 1}（演示数据，配置 Search API Key 后替换为真实结果）。`,
        })),
      })
    }, 600)
  })
}
