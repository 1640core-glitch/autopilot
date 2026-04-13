import { useEffect, type RefObject } from 'react'

type CanvasType = 'cycle' | 'timeline' | 'tree'

export function useCanvasAnimation(
  canvasRef: RefObject<HTMLCanvasElement>,
  type: CanvasType
) {
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let w = 0
    let h = 0
    let frame = 0
    let rafId: number | null = null

    function resize() {
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(devicePixelRatio, 2)
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      ctx!.scale(dpr, dpr)
      w = rect.width
      h = rect.height
    }

    window.addEventListener('resize', resize)

    function draw() {
      frame++
      ctx!.clearRect(0, 0, w, h)
      const t = frame * 0.015

      if (type === 'cycle') {
        const cx = w / 2
        const cy = h / 2
        const r = Math.min(w, h) * 0.3
        const labels = ['ミス発生', '分析', 'マニュアル更新', '改善']
        const n = labels.length
        ctx!.lineWidth = 1
        for (let i = 0; i < n; i++) {
          const a1 = (i / n) * Math.PI * 2 - Math.PI / 2 + t * 0.15
          const a2 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2 + t * 0.15
          const x1 = cx + Math.cos(a1) * r
          const y1 = cy + Math.sin(a1) * r
          const x2 = cx + Math.cos(a2) * r
          const y2 = cy + Math.sin(a2) * r
          ctx!.beginPath()
          ctx!.arc(x1, y1, 18, 0, Math.PI * 2)
          const active = Math.sin(t * 1.5 + i * 1.5) > 0.2
          ctx!.fillStyle = active ? 'rgba(61,126,247,0.18)' : 'rgba(91,156,255,0.08)'
          ctx!.fill()
          ctx!.strokeStyle = active ? 'rgba(61,126,247,0.5)' : 'rgba(91,156,255,0.15)'
          ctx!.stroke()
          ctx!.fillStyle = active ? 'rgba(91,156,255,0.9)' : 'rgba(255,255,255,0.4)'
          ctx!.font = '10px "Noto Sans JP"'
          ctx!.textAlign = 'center'
          ctx!.textBaseline = 'middle'
          ctx!.fillText(labels[i], x1, y1)
          ctx!.beginPath()
          ctx!.moveTo(x1 + Math.cos(a1 + 0.3) * 22, y1 + Math.sin(a1 + 0.3) * 22)
          const mx = (x1 + x2) / 2
          const my = (y1 + y2) / 2
          ctx!.lineTo(mx, my)
          ctx!.strokeStyle = 'rgba(61,126,247,0.1)'
          ctx!.setLineDash([3, 3])
          ctx!.stroke()
          ctx!.setLineDash([])
        }
        ctx!.fillStyle = 'rgba(255,255,255,0.12)'
        ctx!.font = '11px "Noto Sans JP"'
        ctx!.fillText('自己改善', cx, cy - 6)
        ctx!.fillText('エンジン', cx, cy + 8)
      } else if (type === 'timeline') {
        const events = [
          { time: '20:00', label: '指示を出す', color: 'rgba(91,156,255,0.6)' },
          { time: '20:05', label: 'PM AIがタスク分割', color: 'rgba(61,126,247,0.5)' },
          { time: '20:10', label: 'ワーカーAIが開発開始', color: 'rgba(61,126,247,0.5)' },
          { time: '24:00', label: 'PM AIが成果物レビュー', color: 'rgba(61,126,247,0.5)' },
          { time: '2:00', label: '修正 → 再レビュー（自動）', color: 'rgba(61,126,247,0.5)' },
          { time: '翌06:00', label: '「完了しました」と報告', color: 'rgba(91,156,255,0.6)' },
        ]
        const x0 = 60
        const y0 = 25
        const gap = (h - 50) / events.length
        ctx!.beginPath()
        ctx!.moveTo(x0, y0)
        ctx!.lineTo(x0, y0 + gap * (events.length - 1))
        ctx!.strokeStyle = 'rgba(255,255,255,0.06)'
        ctx!.lineWidth = 2
        ctx!.stroke()
        const bracketX = w - 50
        ctx!.beginPath()
        ctx!.moveTo(bracketX, y0 + gap)
        ctx!.lineTo(bracketX + 10, y0 + gap)
        ctx!.lineTo(bracketX + 10, y0 + gap * 4)
        ctx!.lineTo(bracketX, y0 + gap * 4)
        ctx!.strokeStyle = 'rgba(61,126,247,0.15)'
        ctx!.lineWidth = 1
        ctx!.stroke()
        ctx!.save()
        ctx!.translate(bracketX + 22, (y0 + gap + y0 + gap * 4) / 2)
        ctx!.rotate(Math.PI / 2)
        ctx!.fillStyle = 'rgba(91,156,255,0.4)'
        ctx!.font = '10px "Noto Sans JP"'
        ctx!.textAlign = 'center'
        ctx!.fillText('自動で進む', 0, 0)
        ctx!.restore()
        events.forEach((ev, i) => {
          const y = y0 + i * gap
          const pulse = Math.sin(t * 2 - i * 0.8) * 0.5 + 0.5
          ctx!.beginPath()
          ctx!.arc(x0, y, 5 + pulse * 2, 0, Math.PI * 2)
          ctx!.fillStyle = ev.color
          ctx!.fill()
          ctx!.fillStyle = 'rgba(255,255,255,0.3)'
          ctx!.font = '10px "DM Mono"'
          ctx!.textAlign = 'right'
          ctx!.fillText(ev.time, x0 - 14, y + 4)
          ctx!.fillStyle = 'rgba(255,255,255,0.5)'
          ctx!.font = '11px "Noto Sans JP"'
          ctx!.textAlign = 'left'
          ctx!.fillText(ev.label, x0 + 16, y + 4)
        })
      } else if (type === 'tree') {
        function branch(x: number, y: number, angle: number, depth: number, len: number) {
          if (depth > 4 || len < 10) return
          const ex = x + Math.cos(angle) * len
          const ey = y + Math.sin(angle) * len
          ctx!.beginPath()
          ctx!.moveTo(x, y)
          ctx!.lineTo(ex, ey)
          ctx!.strokeStyle = 'rgba(61,126,247,' + (0.06 + depth * 0.04) + ')'
          ctx!.lineWidth = Math.max(0.8, 3 - depth * 0.5)
          ctx!.stroke()
          const active = Math.sin(t + depth * 1.2 + x * 0.01) > 0.1
          ctx!.beginPath()
          ctx!.arc(ex, ey, depth < 2 ? 8 : depth < 3 ? 5 : 3, 0, Math.PI * 2)
          ctx!.fillStyle = active
            ? 'rgba(91,156,255,' + (0.3 - depth * 0.04) + ')'
            : 'rgba(61,126,247,' + (0.15 - depth * 0.02) + ')'
          ctx!.fill()
          if (depth < 2) {
            ctx!.fillStyle = 'rgba(255,255,255,0.35)'
            ctx!.font = '8px "Noto Sans JP"'
            ctx!.textAlign = 'center'
            const treeLabels = ['大きなタスク', 'タスクA', 'タスクB', 'A-1', 'A-2', 'B-1', 'B-2']
            const idx =
              depth === 0 ? 0 : depth === 1 ? (angle < -Math.PI / 2 ? 1 : 2) : 3 + Math.floor(Math.random() * 4)
            if (treeLabels[idx]) ctx!.fillText(treeLabels[idx], ex, ey - 12)
          }
          const spread = 0.55 + Math.sin(t * 0.2 + depth) * 0.08
          branch(ex, ey, angle - spread, depth + 1, len * 0.58)
          branch(ex, ey, angle + spread, depth + 1, len * 0.58)
        }
        branch(w / 2, 25, -Math.PI / 2 + Math.sin(t * 0.1) * 0.02, 0, h * 0.28)
        ctx!.fillStyle = 'rgba(255,255,255,0.15)'
        ctx!.font = '9px "Noto Sans JP"'
        ctx!.textAlign = 'right'
        ctx!.fillText('必要な深さまで自動分割', w - 10, h - 10)
      }

      rafId = requestAnimationFrame(draw)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            resize()
            if (rafId === null) draw()
            observer.unobserve(canvas!)
          }
        })
      },
      { threshold: 0.05 }
    )
    observer.observe(canvas)

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      observer.disconnect()
    }
  }, [canvasRef, type])
}
