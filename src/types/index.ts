/** 涂鸦头像样式（cat/robot/ghost/crown 为驿站奖励解锁款） */
export type AvatarKind =
  | 'square'
  | 'heart'
  | 'flower'
  | 'circle'
  | 'star'
  | 'cat'
  | 'robot'
  | 'ghost'
  | 'crown'

/** 一个自定义 Bot */
export interface Bot {
  id: string
  name: string
  intro: string
  avatar: AvatarKind
  systemPrompt: string
  /** 开场白：新建空会话时自动发出的第一条 AI 消息 */
  greeting?: string
  /** 头顶对话气泡的随机语句集（自建 Bot 缺省时用通用语句） */
  phrases?: string[]
  builtin?: boolean
}

/** 联网检索提供商 */
export type SearchProvider = 'none' | 'tavily' | 'bocha'

/** 联网检索参考来源 */
export interface SearchSource {
  title: string
  url: string
  snippet: string
}

/** 文件树节点（资料包用） */
export interface FileNode {
  name: string
  path: string
  size: number
  children?: FileNode[]
}

/** 消息附件 */
export interface Attachment {
  id: string
  kind: 'image' | 'folder' | 'zip'
  name: string
  /** 原始总大小（字节） */
  size: number
  /** 图片 data URL（仅图片；本地配额不足时可能缺失，UI 显示已失效） */
  dataUrl?: string
  /** 资料包文件数（文件夹 / zip） */
  fileCount?: number
  /** 资料包文件树 */
  fileTree?: FileNode[]
  /** 提取的文本上下文（截断后，拼 prompt 用） */
  extractedText?: string
}

/** 一条聊天消息 */
export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  /** 随消息一起发送的附件 */
  attachments?: Attachment[]
  /** 发送时是否处于联网模式（用户消息标记用） */
  webMode?: boolean
  /** AI 回复附带的参考来源（联网模式） */
  sources?: SearchSource[]
  /** 参考来源是否为演示数据（搜索未配置/失败回退） */
  sourcesDemo?: boolean
  /** 命中本地题库 */
  fromBank?: boolean
  /** 本地演示模式（未配置 Key 或请求失败） */
  demo?: boolean
  /** 深度思考模式（deepseek-reasoner）生成 */
  reasoned?: boolean
  createdAt: number
}

/** 发给 DeepSeek 的消息 */
export interface ApiMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

/** 一个会话（每个 Bot 可有多个会话） */
export interface ChatSession {
  id: string
  botId: string
  /** 会话标题（首条用户消息截取） */
  title: string
  messages: ChatMessage[]
  createdAt: number
  updatedAt: number
}

/** 本地个人账号（无后端） */
export interface Profile {
  nickname: string
  avatarStyle: AvatarKind
  /** 涂鸦头像配色 */
  avatarColor: string
  signature: string
  createdAt: number
}

/** 待办事项 */
export interface TodoItem {
  id: string
  text: string
  done: boolean
  createdAt: number
  doneAt?: number
}

/** 今日历程事件（路标节点） */
export interface JourneyEvent {
  id: string
  /** 事件类型（message/medal/todo/attachment/web/bank/voice/bot/share…） */
  type: string
  /** 节点涂鸦图标（emoji） */
  icon: string
  /** 一句话描述，如「和学习委员聊了聊」 */
  desc: string
  /** 去重键（如 message 用 botId，同一 Bot 当天只记一次） */
  key?: string
  at: number
}
