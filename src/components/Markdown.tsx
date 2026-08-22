import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/** 手绘卡通风格的轻量 Markdown 渲染：粗体/斜体/行内代码/代码块(复制)/列表/链接 */

function extractText(node: React.ReactNode): string {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(extractText).join('')
  if (typeof node === 'object' && 'props' in node) {
    return extractText((node as React.ReactElement<{ children?: React.ReactNode }>).props.children)
  }
  return ''
}

function CodeBlock({ children }: { children?: React.ReactNode }) {
  const [copied, setCopied] = useState(false)
  const raw = extractText(children)
  // 从 code 子节点的 className 里取语言标签
  let lang = ''
  if (children && typeof children === 'object' && !Array.isArray(children) && 'props' in children) {
    const cls = (children as React.ReactElement<{ className?: string }>).props.className ?? ''
    const m = /language-(\w+)/.exec(cls)
    if (m) lang = m[1]
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(raw)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard 不可用则忽略 */
    }
  }

  return (
    <div className="doodle-soft my-2 overflow-hidden bg-[#f5f2e9]">
      <div className="flex items-center justify-between border-b-2 border-dashed border-[#1a1a1a]/25 px-3 py-1">
        <span className="font-hand text-sm leading-none text-[#1a1a1a]/60">
          {lang || 'code'}
        </span>
        <button
          type="button"
          onClick={copy}
          className="rounded-full border-2 border-[#1a1a1a] bg-white px-2 py-0.5 font-body text-[10px] font-extrabold transition-colors hover:bg-[#fff3c4]"
        >
          {copied ? '✓ 已复制' : '复制'}
        </button>
      </div>
      <pre className="chat-scroll overflow-x-auto px-3 py-2 font-mono text-[13px] leading-relaxed">
        {children}
      </pre>
    </div>
  )
}

export default function Markdown({ text }: { text: string }) {
  return (
    <div className="markdown-body font-body text-[15px] font-semibold leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          strong: ({ children }) => <strong className="font-extrabold">{children}</strong>,
          em: ({ children }) => <em className="italic">{children}</em>,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="font-extrabold text-[#1a1a1a] underline decoration-wavy underline-offset-2 hover:bg-[#fff3c4]"
            >
              {children}
            </a>
          ),
          code: ({ className, children }) =>
            className?.startsWith('language-') ? (
              <code className={className}>{children}</code>
            ) : (
              <code className="rounded-md border-2 border-[#1a1a1a]/70 bg-[#fff3c4] px-1 py-px font-mono text-[13px]">
                {children}
              </code>
            ),
          pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
          ul: ({ children }) => (
            <ul className="my-1 list-disc space-y-0.5 pl-5 marker:text-[#1a1a1a]">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="my-1 list-decimal space-y-0.5 pl-5">{children}</ol>
          ),
          p: ({ children }) => <p className="my-1 first:mt-0 last:mb-0">{children}</p>,
          h1: ({ children }) => <p className="my-1 font-hand text-2xl">{children}</p>,
          h2: ({ children }) => <p className="my-1 font-hand text-xl">{children}</p>,
          h3: ({ children }) => <p className="my-1 font-hand text-lg">{children}</p>,
          blockquote: ({ children }) => (
            <blockquote className="my-1 border-l-4 border-[#1a1a1a]/50 pl-3 text-[#1a1a1a]/70">
              {children}
            </blockquote>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  )
}
