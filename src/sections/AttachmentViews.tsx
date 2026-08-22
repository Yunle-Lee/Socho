import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { DoodleFolder } from '@/components/doodle/DoodleAvatar'
import { formatSize } from '@/lib/attachments'
import type { Attachment, FileNode } from '@/types'

/** 消息气泡里的附件展示：图片缩略图网格 / 资料包卡片 / Lightbox */

export function AttachmentList({
  attachments,
  onImageClick,
}: {
  attachments: Attachment[]
  onImageClick: (url: string) => void
}) {
  const images = attachments.filter((a) => a.kind === 'image')
  const packages = attachments.filter((a) => a.kind !== 'image')
  return (
    <div className="space-y-2">
      {images.length > 0 && <ImageGrid images={images} onImageClick={onImageClick} />}
      {packages.map((a) => (
        <PackageCard key={a.id} att={a} />
      ))}
    </div>
  )
}

function ImageGrid({
  images,
  onImageClick,
}: {
  images: Attachment[]
  onImageClick: (url: string) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {images.map((a) =>
        a.dataUrl ? (
          <button
            key={a.id}
            type="button"
            title={`${a.name}（点击放大）`}
            onClick={() => onImageClick(a.dataUrl!)}
            className="doodle-soft wiggle overflow-hidden bg-white p-1"
          >
            <img
              src={a.dataUrl}
              alt={a.name}
              className="h-20 w-20 rounded-lg object-cover"
            />
          </button>
        ) : (
          <div
            key={a.id}
            className="doodle-soft flex h-24 w-24 flex-col items-center justify-center bg-[#f5f2e9] p-2 text-center"
            title={a.name}
          >
            <span className="font-body text-[10px] font-bold text-[#1a1a1a]/60">
              🖼 图片已失效
            </span>
            <span className="font-body mt-0.5 text-[9px] font-semibold text-[#1a1a1a]/40">
              本地存储配额不足
            </span>
          </div>
        ),
      )}
    </div>
  )
}

function PackageCard({ att }: { att: Attachment }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="doodle-soft bg-white px-3 py-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 text-left"
      >
        <DoodleFolder size={26} />
        <span className="min-w-0 flex-1">
          <span className="font-body block truncate text-sm font-extrabold">
            {att.kind === 'zip' ? '🗜' : '📁'} {att.name}
          </span>
          <span className="font-body text-[11px] font-semibold text-[#1a1a1a]/50">
            {att.fileCount ?? 0} 个文件 · {formatSize(att.size)}
            {att.extractedText ? ' · 已提取文本' : ''}
          </span>
        </span>
        {open ? (
          <ChevronDown className="h-4 w-4 shrink-0" strokeWidth={2.6} />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0" strokeWidth={2.6} />
        )}
      </button>
      {open && att.fileTree && att.fileTree.length > 0 && (
        <div className="chat-scroll mt-2 max-h-48 overflow-y-auto border-t-2 border-dashed border-[#1a1a1a]/25 pt-1.5">
          {att.fileTree.map((n) => (
            <TreeNode key={n.path} node={n} depth={0} />
          ))}
        </div>
      )}
    </div>
  )
}

function TreeNode({ node, depth }: { node: FileNode; depth: number }) {
  const [open, setOpen] = useState(depth === 0)
  const isDir = !!node.children
  return (
    <div style={{ paddingLeft: depth * 14 }}>
      <div
        className={`font-body flex items-center gap-1 py-px text-[12px] font-semibold text-[#1a1a1a]/75 ${
          isDir ? 'cursor-pointer select-none hover:bg-[#fff3c4]/60' : ''
        }`}
        onClick={isDir ? () => setOpen((v) => !v) : undefined}
      >
        <span className="w-4 shrink-0 text-center">
          {isDir ? (open ? '▾' : '▸') : ''}
        </span>
        <span className="shrink-0">{isDir ? '📂' : '📄'}</span>
        <span className="truncate">{node.name}</span>
        {!isDir && (
          <span className="shrink-0 text-[10px] text-[#1a1a1a]/40">{formatSize(node.size)}</span>
        )}
      </div>
      {isDir && open && node.children!.map((c) => <TreeNode key={c.path} node={c} depth={depth + 1} />)}
    </div>
  )
}

/** 简单 Lightbox 遮罩层 */
export function Lightbox({ url, onClose }: { url: string; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a1a1a]/60 p-6"
      onClick={onClose}
    >
      <div className="doodle max-h-[85vh] max-w-[85vw] bg-[#fdfcf8] p-3">
        <img
          src={url}
          alt="预览"
          className="max-h-[75vh] max-w-[80vw] rounded-xl object-contain"
        />
        <p className="font-body mt-2 text-center text-xs font-bold text-[#1a1a1a]/50">
          点击任意处关闭
        </p>
      </div>
    </div>
  )
}
