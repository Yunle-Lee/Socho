import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { DEFAULT_PHRASES } from '@/data/bots'
import { SKIN_REWARDS, type RewardDef } from '@/lib/rewards'
import type { Bot } from '@/types'

/**
 * Socho 3D 动物园：一只 Bot 对应一只低多边形小动物，横向一字排开。
 * - 5 种造型循环（圆球 / 立方体 / 猫耳球 / 宝石 / 胶囊），柔和卡通配色
 * - 独立浮动相位；选中的更大、跳得更高、脚下有光环
 * - 点击某只动物 = 切换选中 Bot，并触发弹跳 + 眨眼 + 头顶气泡 + 换肤条
 * - 驿站奖励皮肤：点击动物弹出换肤条，给该动物换已解锁的主题色
 * - 每隔几秒随机在某只动物头顶弹出手绘风对话气泡（HTML 覆盖层，投影对齐）
 * - 动画循环零每帧分配；卸载 / bots 变化时完整 dispose
 */

interface Props {
  bots: Bot[]
  activeBotId: string
  onSelect: (id: string) => void
  /** 计数器：变化时全体动物欢呼跳动 + 弹庆祝气泡（成就解锁联动） */
  celebrate?: number
  /** AI 流式回复期间为 true：当前 Bot 的动物做说话动画（快速小弹跳 + 嘴巴开合） */
  speaking?: boolean
  /** 皮肤选择：botId → 皮肤 id（socho:skins） */
  skins?: Record<string, string>
  /** 已解锁的皮肤奖励 */
  unlockedSkins?: RewardDef[]
  /** 换肤回调（持久化由外层负责） */
  onSkinChange?: (botId: string, skinId: string) => void
  className?: string
}

interface Animal {
  botId: string
  phrases: string[]
  group: THREE.Group
  eyes: THREE.Mesh[]
  pupils: THREE.Mesh[]
  mouth: THREE.Mesh
  talkMouth: THREE.Mesh
  baseX: number
  phase: number
  bounceT: number
  blinkT: number
}

interface BubbleState {
  key: number
  botId: string
  text: string
}

const PALETTE = [0xffd66e, 0xa8dff0, 0xffb3c6, 0xb8e6b0, 0xd6c4f5]

// 复用的临时对象，避免动画循环里每帧分配
const _v3 = new THREE.Vector3()
const _raycaster = new THREE.Raycaster()
const _pointer = new THREE.Vector2()

interface Disposable {
  dispose(): void
}

/** 按造型编号创建一只小动物（faceZ = 脸部装饰所在的 z 平面） */
function buildAnimal(variant: number, colorHex: number, trash: Disposable[]): THREE.Group {
  const group = new THREE.Group()
  const track = <T extends Disposable>(x: T): T => {
    trash.push(x)
    return x
  }

  const bodyMat = track(
    new THREE.MeshStandardMaterial({ color: colorHex, flatShading: true, roughness: 0.8 }),
  )
  const dark = new THREE.Color(colorHex).multiplyScalar(0.78)
  const footMat = track(new THREE.MeshStandardMaterial({ color: dark, flatShading: true }))
  // 皮肤换装用：材质引用挂到 userData
  group.userData.bodyMat = bodyMat
  group.userData.footMat = footMat

  let faceZ = 1.1

  if (variant === 0) {
    // 圆球
    const geo = track(new THREE.IcosahedronGeometry(1.35, 1))
    group.add(new THREE.Mesh(geo, bodyMat))
    faceZ = 1.1
  } else if (variant === 1) {
    // 立方体
    const geo = track(new THREE.BoxGeometry(1.9, 1.9, 1.9))
    group.add(new THREE.Mesh(geo, bodyMat))
    faceZ = 0.88
  } else if (variant === 2) {
    // 猫耳球
    const geo = track(new THREE.IcosahedronGeometry(1.15, 1))
    group.add(new THREE.Mesh(geo, bodyMat))
    const earGeo = track(new THREE.ConeGeometry(0.42, 0.8, 5))
    const earL = new THREE.Mesh(earGeo, bodyMat)
    earL.position.set(-0.72, 1.15, 0)
    earL.rotation.z = 0.25
    const earR = new THREE.Mesh(earGeo, bodyMat)
    earR.position.set(0.72, 1.15, 0)
    earR.rotation.z = -0.25
    group.add(earL, earR)
    faceZ = 0.95
  } else if (variant === 3) {
    // 宝石体（压扁 z 让脸好贴）
    const geo = track(new THREE.OctahedronGeometry(1.45, 0))
    const body = new THREE.Mesh(geo, bodyMat)
    body.scale.z = 0.72
    group.add(body)
    faceZ = 0.95
  } else {
    // 胶囊
    const geo = track(new THREE.CapsuleGeometry(0.95, 0.9, 4, 10))
    group.add(new THREE.Mesh(geo, bodyMat))
    faceZ = 0.9
  }

  // 眼睛
  const eyeGeo = track(new THREE.SphereGeometry(0.26, 14, 14))
  const eyeMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }))
  const pupilGeo = track(new THREE.SphereGeometry(0.115, 10, 10))
  const pupilMat = track(new THREE.MeshBasicMaterial({ color: 0x1a1a1a }))
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat)
  eyeL.position.set(-0.48, 0.35, faceZ)
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat)
  eyeR.position.set(0.48, 0.35, faceZ)
  const pupilL = new THREE.Mesh(pupilGeo, pupilMat)
  pupilL.position.set(-0.48, 0.35, faceZ + 0.22)
  const pupilR = new THREE.Mesh(pupilGeo, pupilMat)
  pupilR.position.set(0.48, 0.35, faceZ + 0.22)
  group.add(eyeL, eyeR, pupilL, pupilR)
  group.userData.eyes = [eyeL, eyeR]
  group.userData.pupils = [pupilL, pupilR]

  // 腮红
  const cheekGeo = track(new THREE.SphereGeometry(0.15, 10, 10))
  const cheekMat = track(new THREE.MeshBasicMaterial({ color: 0xff9fb0 }))
  const cheekL = new THREE.Mesh(cheekGeo, cheekMat)
  cheekL.position.set(-0.85, -0.05, faceZ - 0.08)
  cheekL.scale.set(1, 0.7, 0.4)
  const cheekR = new THREE.Mesh(cheekGeo, cheekMat)
  cheekR.position.set(0.85, -0.05, faceZ - 0.08)
  cheekR.scale.set(1, 0.7, 0.4)
  group.add(cheekL, cheekR)

  // 微笑嘴
  const mouthGeo = track(new THREE.TorusGeometry(0.28, 0.05, 8, 20, Math.PI))
  const mouth = new THREE.Mesh(mouthGeo, pupilMat)
  mouth.position.set(0, -0.28, faceZ + 0.1)
  mouth.rotation.z = Math.PI
  group.add(mouth)

  // 说话嘴：黑色椭圆，说话时缩放模拟开合（平时隐藏）
  const talkGeo = track(new THREE.SphereGeometry(0.2, 12, 12))
  const talkMouth = new THREE.Mesh(talkGeo, pupilMat)
  talkMouth.position.set(0, -0.3, faceZ + 0.12)
  talkMouth.scale.set(1.1, 0.7, 0.45)
  talkMouth.visible = false
  group.add(talkMouth)
  group.userData.mouth = mouth
  group.userData.talkMouth = talkMouth

  // 小脚
  const footGeo = track(new THREE.SphereGeometry(0.28, 10, 10))
  const footL = new THREE.Mesh(footGeo, footMat)
  footL.position.set(-0.5, -1.35, 0.3)
  footL.scale.set(1, 0.55, 1.1)
  const footR = new THREE.Mesh(footGeo, footMat)
  footR.position.set(0.5, -1.35, 0.3)
  footR.scale.set(1, 0.55, 1.1)
  group.add(footL, footR)

  return group
}

export default function Mascot3D({ bots, activeBotId, onSelect, celebrate, speaking, skins, unlockedSkins, onSkinChange, className }: Props) {
  const mountRef = useRef<HTMLDivElement>(null)
  const bubbleElRef = useRef<HTMLDivElement>(null)
  const [bubble, setBubble] = useState<BubbleState | null>(null)
  /** 换肤条当前对应的动物（点击动物开合） */
  const [pickerBot, setPickerBot] = useState<string | null>(null)

  // 供渲染循环读取的最新值（避免重建场景）
  const activeIdRef = useRef(activeBotId)
  const onSelectRef = useRef(onSelect)
  const animalsRef = useRef<Animal[]>([])
  const bubbleStateRef = useRef<BubbleState | null>(null)

  useEffect(() => {
    activeIdRef.current = activeBotId
  }, [activeBotId])
  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  // AI 说话状态（流式回复期间当前动物嘴巴开合 + 快速小弹跳）
  const speakingRef = useRef(!!speaking)
  useEffect(() => {
    speakingRef.current = !!speaking
  }, [speaking])

  const showBubble = (botId: string, text: string) => {
    const b = { key: Date.now() + Math.random(), botId, text }
    bubbleStateRef.current = b
    setBubble(b)
    if (bubbleElRef.current) bubbleElRef.current.style.visibility = 'hidden'
  }
  const showBubbleRef = useRef(showBubble)
  showBubbleRef.current = showBubble

  // 成就解锁欢呼：全体弹跳眨眼 + 随机一只弹庆祝气泡
  useEffect(() => {
    if (!celebrate) return
    const animals = animalsRef.current
    for (const a of animals) {
      a.bounceT = 1
      a.blinkT = 1
    }
    if (animals.length > 0) {
      const lucky = animals[Math.floor(Math.random() * animals.length)]
      showBubbleRef.current(lucky.botId, '🎉 新成就解锁啦！')
    }
  }, [celebrate])

  const botIdsKey = bots.map((b) => b.id).join('|')

  // 皮肤应用：skins 变化时直接改材质颜色（不重建场景）
  useEffect(() => {
    for (const a of animalsRef.current) {
      const idx = bots.findIndex((b) => b.id === a.botId)
      const base = PALETTE[Math.max(0, idx) % PALETTE.length]
      const skinId = skins?.[a.botId]
      const skin = skinId ? SKIN_REWARDS.find((s) => s.id === skinId) : undefined
      const hex = skin?.color ?? base
      const bodyMat = a.group.userData.bodyMat as THREE.MeshStandardMaterial | undefined
      const footMat = a.group.userData.footMat as THREE.MeshStandardMaterial | undefined
      bodyMat?.color.setHex(hex)
      footMat?.color.setHex(new THREE.Color(hex).multiplyScalar(0.78).getHex())
    }
  }, [skins, bots, botIdsKey])

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    const trash: Disposable[] = []
    const width = mount.clientWidth || 400
    const height = mount.clientHeight || 140

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100)
    camera.position.set(0, 0.3, 7.2)

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.domElement.style.cursor = 'pointer'
    mount.appendChild(renderer.domElement)

    /* ---- 灯光 ---- */
    scene.add(new THREE.AmbientLight(0xffffff, 0.85))
    const dir = new THREE.DirectionalLight(0xfff6e0, 1.4)
    dir.position.set(3, 5, 4)
    scene.add(dir)

    /* ---- 动物们：横向一字排开 ---- */
    const n = bots.length
    const spacing = n <= 1 ? 0 : Math.min(2.3, 11 / (n - 1))
    const animals: Animal[] = bots.map((bot, i) => {
      const group = buildAnimal(i % 5, PALETTE[i % PALETTE.length], trash)
      const baseX = (i - (n - 1) / 2) * spacing
      group.position.set(baseX, 0, 0)
      group.scale.setScalar(0.8)
      group.userData.botId = bot.id
      scene.add(group)
      return {
        botId: bot.id,
        phrases: bot.phrases && bot.phrases.length > 0 ? bot.phrases : DEFAULT_PHRASES,
        group,
        eyes: group.userData.eyes as THREE.Mesh[],
        pupils: group.userData.pupils as THREE.Mesh[],
        mouth: group.userData.mouth as THREE.Mesh,
        talkMouth: group.userData.talkMouth as THREE.Mesh,
        baseX,
        phase: i * 1.37,
        bounceT: 0,
        blinkT: 0,
      }
    })
    animalsRef.current = animals

    /* ---- 选中光环（复用一个，每帧挪到选中动物脚下） ---- */
    const ringGeo = new THREE.TorusGeometry(1.1, 0.09, 10, 28)
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffc94d })
    trash.push(ringGeo, ringMat)
    const ring = new THREE.Mesh(ringGeo, ringMat)
    ring.rotation.x = Math.PI / 2
    ring.position.y = -1.72
    scene.add(ring)

    /* ---- 点击：射线拾取 → 切换 Bot + 弹跳眨眼 + 气泡 ---- */
    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      _pointer.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      )
      _raycaster.setFromCamera(_pointer, camera)
      const hits = _raycaster.intersectObjects(scene.children, true)
      for (const hit of hits) {
        let obj: THREE.Object3D | null = hit.object
        while (obj && !obj.userData.botId) obj = obj.parent
        if (obj) {
          const botId = obj.userData.botId as string
          const animal = animals.find((a) => a.botId === botId)
          if (animal) {
            animal.bounceT = 1
            animal.blinkT = 1
            showBubbleRef.current(
              botId,
              animal.phrases[Math.floor(Math.random() * animal.phrases.length)],
            )
          }
          onSelectRef.current(botId)
          // 换肤条：点同一只收起，点另一只切换
          setPickerBot((prev) => (prev === botId ? null : botId))
          break
        }
      }
    }
    renderer.domElement.addEventListener('pointerdown', onPointerDown)

    /* ---- 随机气泡：每 2.5-4.5 秒在某只动物头顶弹出，停留 2-3 秒 ---- */
    let nextShowAt = performance.now() + 1200
    let hideAt = 0
    const bubbleTimer = window.setInterval(() => {
      const now = performance.now()
      const cur = bubbleStateRef.current
      if (cur && now >= hideAt) {
        bubbleStateRef.current = null
        setBubble(null)
        return
      }
      if (!cur && now >= nextShowAt && animals.length > 0) {
        const a = animals[Math.floor(Math.random() * animals.length)]
        showBubbleRef.current(
          a.botId,
          a.phrases[Math.floor(Math.random() * a.phrases.length)],
        )
        hideAt = now + 2200 + Math.random() * 800
        nextShowAt = hideAt + 1200 + Math.random() * 2000
      }
    }, 300)

    /* ---- 尺寸自适应 ---- */
    const ro = new ResizeObserver(() => {
      const w = mount.clientWidth
      const h = mount.clientHeight
      if (w > 0 && h > 0) {
        renderer.setSize(w, h)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
      }
    })
    ro.observe(mount)

    /* ---- 动画循环 ---- */
    const clock = new THREE.Clock()
    let raf = 0

    const animate = () => {
      raf = requestAnimationFrame(animate)
      const dt = Math.min(clock.getDelta(), 0.05)
      const t = clock.elapsedTime

      for (const a of animals) {
        const active = a.botId === activeIdRef.current
        const targetScale = active ? 1.18 : 0.8
        const amp = active ? 0.34 : 0.15

        // 浮动 + 选中跳更高
        a.group.position.y = Math.sin(t * 1.7 + a.phase) * amp + (active ? 0.28 : 0)
        a.group.rotation.y = Math.sin(t * 0.6 + a.phase) * 0.22
        a.group.rotation.z = Math.sin(t * 0.9 + a.phase * 2) * 0.03

        // 缩放（含点击弹跳）
        let s = a.group.scale.x + (targetScale - a.group.scale.x) * Math.min(1, dt * 6)
        if (a.bounceT > 0) {
          a.bounceT = Math.max(0, a.bounceT - dt * 1.7)
          s += Math.sin(a.bounceT * Math.PI) * 0.25
        }
        a.group.scale.setScalar(s)

        // 随机眨眼 + 点击眨眼
        if (a.blinkT === 0 && Math.random() < 0.004) a.blinkT = 1
        if (a.blinkT > 0) {
          a.blinkT = Math.max(0, a.blinkT - dt * 4)
          const sy = 1 - Math.sin(a.blinkT * Math.PI) * 0.88
          for (const e of a.eyes) e.scale.y = sy
          for (const p of a.pupils) p.scale.y = sy
        }

        // 说话动画：当前动物 + speaking 期间，嘴巴开合 + 快速小幅弹跳
        const talking = speakingRef.current && a.botId === activeIdRef.current
        if (talking) {
          a.mouth.visible = false
          a.talkMouth.visible = true
          a.talkMouth.scale.set(1.1, 0.35 + 0.55 * Math.abs(Math.sin(t * 13 + a.phase)), 0.45)
          a.group.position.y += Math.abs(Math.sin(t * 9 + a.phase)) * 0.07
        } else if (a.talkMouth.visible) {
          a.talkMouth.visible = false
          a.mouth.visible = true
        }
      }

      // 光环跟随选中动物
      const cur = animals.find((a) => a.botId === activeIdRef.current)
      if (cur) {
        ring.visible = true
        ring.position.x += (cur.baseX - ring.position.x) * Math.min(1, dt * 8)
        ring.scale.setScalar(cur.group.scale.x)
        ring.rotation.z = t * 0.8
      } else {
        ring.visible = false
      }

      // 气泡投影对齐（直接写 DOM，不触发 React 重渲染）
      const b = bubbleStateRef.current
      const el = bubbleElRef.current
      if (b && el) {
        const a = animals.find((x) => x.botId === b.botId)
        if (a) {
          _v3.set(0, 2.05, 0).applyMatrix4(a.group.matrixWorld).project(camera)
          const w = mount.clientWidth
          const h = mount.clientHeight
          el.style.left = `${((_v3.x + 1) / 2) * w}px`
          el.style.top = `${((1 - _v3.y) / 2) * h - 8}px`
          el.style.visibility = 'visible'
        }
      }

      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(raf)
      window.clearInterval(bubbleTimer)
      ro.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      animalsRef.current = []
      bubbleStateRef.current = null
      for (const d of trash) d.dispose()
      renderer.dispose()
      mount.removeChild(renderer.domElement)
    }
    // bots 列表（id 顺序）变化时重建场景
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [botIdsKey])

  const pickerBotName = pickerBot ? bots.find((b) => b.id === pickerBot)?.name : undefined
  const pickerSkin = pickerBot ? skins?.[pickerBot] : undefined

  return (
    <div ref={mountRef} className={`relative ${className ?? ''}`}>
      {bubble && (
        <div ref={bubbleElRef} key={bubble.key} className="speech-bubble" style={{ visibility: 'hidden' }}>
          {bubble.text}
        </div>
      )}

      {/* 换肤条：点击动物弹出，给该动物换已解锁的驿站皮肤 */}
      {pickerBot && (
        <div className="doodle-soft msg-pop absolute bottom-1 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 bg-[#fdfcf8] px-3 py-1.5">
          <span className="font-hand whitespace-nowrap text-lg leading-none">
            🎨 {pickerBotName ?? ''}换装
          </span>
          {/* 默认配色 */}
          <button
            type="button"
            title="默认配色"
            onClick={() => onSkinChange?.(pickerBot, '')}
            className={`doodle-circle flex h-7 w-7 items-center justify-center bg-white font-body text-[10px] font-extrabold ${
              !pickerSkin ? 'ring-2 ring-[#1a1a1a] ring-offset-1' : ''
            }`}
          >
            原
          </button>
          {(unlockedSkins ?? []).map((s) => (
            <button
              key={s.id}
              type="button"
              title={s.name}
              onClick={() => onSkinChange?.(pickerBot, s.id)}
              className={`h-7 w-7 rounded-full border-[3px] border-[#1a1a1a] transition-transform hover:scale-110 ${
                pickerSkin === s.id ? 'ring-2 ring-[#1a1a1a] ring-offset-1' : ''
              }`}
              style={{ backgroundColor: `#${(s.color ?? 0).toString(16).padStart(6, '0')}` }}
            />
          ))}
          {(unlockedSkins ?? []).length === 0 && (
            <span className="font-body whitespace-nowrap text-[10px] font-bold text-[#1a1a1a]/45">
              沿丝路前进可解锁皮肤 🐫
            </span>
          )}
          <button
            type="button"
            title="收起"
            onClick={() => setPickerBot(null)}
            className="font-body px-1 text-sm font-extrabold text-[#1a1a1a]/50 hover:text-[#1a1a1a]"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  )
}
