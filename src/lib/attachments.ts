import JSZip from 'jszip'
import type { Attachment, FileNode } from '@/types'

/**
 * 附件处理：
 * - 图片：读为 data URL，超过 2MB 用 canvas 压缩（多轮降质/降尺寸），仍超则拒绝
 * - 文件夹 / zip：纯前端解析 → 文件树 + 文本类文件内容提取（截断）
 * - 只保留文件树与提取文本，原始二进制不进 localStorage
 */

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024 // 2MB
const PER_FILE_TEXT_LIMIT = 2000 // 单文件截断
const TOTAL_TEXT_LIMIT = 8000 // 单资料包总截断
const MAX_TEXT_FILE_BYTES = 512 * 1024 // 超大文本文件直接跳过读取

const TEXT_EXTS = new Set([
  'txt', 'md', 'markdown', 'js', 'jsx', 'ts', 'tsx', 'py', 'json', 'html', 'htm',
  'css', 'csv', 'xml', 'yml', 'yaml', 'java', 'c', 'cpp', 'h', 'hpp', 'go', 'rs',
  'sql', 'sh', 'bat', 'ini', 'toml', 'vue', 'svelte', 'log',
])

let attSeq = 0
const attId = () => `att-${Date.now().toString(36)}-${attSeq++}`

function extOf(name: string): string {
  const i = name.lastIndexOf('.')
  return i >= 0 ? name.slice(i + 1).toLowerCase() : ''
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/* ---------------- 图片 ---------------- */

function readAsDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = () => reject(new Error('read failed'))
    r.readAsDataURL(blob)
  })
}

/** 压缩图片到 2MB 以内（canvas 缩放 + JPEG 降质，最多 4 轮） */
async function compressImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  let { width, height } = bitmap
  // 先按最长边 1600 缩放
  const scale0 = Math.min(1, 1600 / Math.max(width, height))
  width = Math.round(width * scale0)
  height = Math.round(height * scale0)

  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  let quality = 0.85

  for (let round = 0; round < 4; round++) {
    canvas.width = width
    canvas.height = height
    ctx.drawImage(bitmap, 0, 0, width, height)
    const blob: Blob | null = await new Promise((res) =>
      canvas.toBlob(res, 'image/jpeg', quality),
    )
    if (blob && blob.size <= MAX_IMAGE_BYTES) {
      bitmap.close()
      return readAsDataURL(blob)
    }
    quality = Math.max(0.4, quality - 0.15)
    width = Math.round(width * 0.75)
    height = Math.round(height * 0.75)
  }
  bitmap.close()
  throw new Error('compress failed')
}

export interface ProcessResult {
  items: Attachment[]
  errors: string[]
}

export async function processImages(files: File[]): Promise<ProcessResult> {
  const items: Attachment[] = []
  const errors: string[] = []
  for (const file of files) {
    if (!file.type.startsWith('image/')) {
      errors.push(`「${file.name}」不是图片文件`)
      continue
    }
    try {
      const dataUrl =
        file.size <= MAX_IMAGE_BYTES ? await readAsDataURL(file) : await compressImage(file)
      items.push({ id: attId(), kind: 'image', name: file.name, size: file.size, dataUrl })
    } catch {
      errors.push(`「${file.name}」超过 2MB 且压缩失败，已跳过`)
    }
  }
  return { items, errors }
}

/* ---------------- 文件树 & 文本提取 ---------------- */

interface FlatEntry {
  path: string
  size: number
  readText?: () => Promise<string>
}

function buildTree(entries: FlatEntry[]): FileNode[] {
  const root: FileNode[] = []
  for (const e of entries) {
    const parts = e.path.split('/').filter(Boolean)
    let level = root
    let cur = ''
    for (let i = 0; i < parts.length; i++) {
      cur = cur ? `${cur}/${parts[i]}` : parts[i]
      let node = level.find((n) => n.name === parts[i])
      if (!node) {
        node = { name: parts[i], path: cur, size: 0 }
        level.push(node)
      }
      if (i < parts.length - 1) {
        node.children = node.children ?? []
        level = node.children
      } else {
        node.size = e.size
      }
    }
  }
  // 目录排前面、同级按名字
  const sortRec = (nodes: FileNode[]) => {
    nodes.sort((a, b) =>
      a.children && !b.children ? -1 : !a.children && b.children ? 1 : a.name.localeCompare(b.name),
    )
    nodes.forEach((n) => n.children && sortRec(n.children))
  }
  sortRec(root)
  return root
}

async function extractTexts(entries: FlatEntry[]): Promise<string> {
  const chunks: string[] = []
  let total = 0
  for (const e of entries) {
    if (total >= TOTAL_TEXT_LIMIT) break
    if (!e.readText || !TEXT_EXTS.has(extOf(e.path)) || e.size > MAX_TEXT_FILE_BYTES) continue
    try {
      let text = await e.readText()
      if (text.length > PER_FILE_TEXT_LIMIT) {
        text = `${text.slice(0, PER_FILE_TEXT_LIMIT)}\n…（本文件已截断）`
      }
      const chunk = `--- ${e.path} ---\n${text}`
      chunks.push(chunk)
      total += chunk.length
    } catch {
      /* 单个文件读取失败跳过 */
    }
  }
  let out = chunks.join('\n\n')
  if (out.length > TOTAL_TEXT_LIMIT) out = `${out.slice(0, TOTAL_TEXT_LIMIT)}\n…（资料包内容已截断）`
  return out
}

function packageAttachment(
  kind: 'folder' | 'zip',
  name: string,
  totalSize: number,
  fileTree: FileNode[],
  fileCount: number,
  extractedText: string,
): Attachment {
  return { id: attId(), kind, name, size: totalSize, fileCount, fileTree, extractedText }
}

/* ---------------- 文件夹 ---------------- */

export async function processFolder(files: File[]): Promise<Attachment> {
  const entries: FlatEntry[] = files.map((f) => ({
    path: (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name,
    size: f.size,
    readText: () => f.text(),
  }))
  const tree = buildTree(entries)
  const extractedText = await extractTexts(entries)
  const topName = entries[0]?.path.split('/')[0] ?? '文件夹'
  const totalSize = files.reduce((s, f) => s + f.size, 0)
  return packageAttachment('folder', topName, totalSize, tree, entries.length, extractedText)
}

/* ---------------- ZIP 压缩包 ---------------- */

export async function processZip(file: File): Promise<Attachment> {
  const zip = await JSZip.loadAsync(file)
  const entries: FlatEntry[] = []
  zip.forEach((path, entry) => {
    if (entry.dir) return
    entries.push({
      path,
      size: (entry as unknown as { _data?: { uncompressedSize?: number } })._data
        ?.uncompressedSize ?? 0,
      readText: () => entry.async('string'),
    })
  })
  const tree = buildTree(entries)
  const extractedText = await extractTexts(entries)
  const totalSize = entries.reduce((s, e) => s + e.size, 0)
  return packageAttachment('zip', file.name.replace(/\.zip$/i, ''), totalSize, tree, entries.length, extractedText)
}

/**
 * 生成发给 DeepSeek 的附件上下文文本：
 * - 图片 → 占位说明（deepseek-chat 不支持视觉）
 * - 资料包 → 文件树概况 + 提取文本
 */
export function attachmentsToPrompt(attachments: Attachment[]): string {
  const parts: string[] = []
  for (const a of attachments) {
    if (a.kind === 'image') {
      parts.push(`[用户上传了图片：${a.name}]（当前模型无法查看图片内容，请告知用户）`)
    } else {
      const header = `以下是用户上传的资料包「${a.name}」（${a.kind === 'zip' ? '压缩包' : '文件夹'}，共 ${a.fileCount ?? 0} 个文件）的内容：`
      parts.push(a.extractedText ? `${header}\n${a.extractedText}` : `${header}\n（其中没有可提取的文本文件）`)
    }
  }
  return parts.join('\n\n')
}
