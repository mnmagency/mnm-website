/**
 * CelebrationIntro: a full-screen animated intro shown once per visit
 * during a date window, e.g. Qatar National Day.
 *
 * Layers, back to front:
 *   1. Deep maroon night-sky background
 *   2. Canvas of waving Qatari flags (a huge backdrop flag, a mid flag,
 *      and a front flag on a pole), each sweeping in at its own time
 *   3. Canvas of fireworks in white, gold and maroon-pink, building to a
 *      finale
 *   4. The title, date and greeting from Sanity, with the M&M logo
 *   5. Skip button and a progress bar for the full duration
 *
 * Every word on screen comes from Sanity (navigation.celebrationIntro).
 * Shown once per browser session, only between startDate and endDate
 * (Qatar time), never on ad landing pages (/lp) and never to crawlers.
 * Visitors who prefer reduced motion get still flags and no fireworks.
 */

'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

type Props = {
  enabled?: boolean
  startDate?: string
  endDate?: string
  durationSeconds?: number
  eyebrow?: string
  title?: string
  message?: string
  skipLabel?: string
  logoUrl?: string
  brandName?: string
  rtl?: boolean
}

const MAROON = '#8A1538'
const FADE_OUT_MS = 900

const PALETTES = [
  ['#ffffff', '#ffe9b8'],
  ['#f2c46d', '#fff4d6'],
  ['#ff5c8a', '#ffffff'],
  ['#ffffff', '#ff8fae'],
  ['#e6b656', '#ffffff'],
]

function qatarToday(): string {
  // en-CA formats as YYYY-MM-DD, the same shape as a Sanity date field.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Qatar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3)
const rand = (a: number, b: number) => a + Math.random() * (b - a)

export default function CelebrationIntro({
  enabled,
  startDate,
  endDate,
  durationSeconds = 20,
  eyebrow,
  title,
  message,
  skipLabel,
  logoUrl,
  brandName,
  rtl,
}: Props) {
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const flagsRef = useRef<HTMLCanvasElement>(null)
  const fireRef = useRef<HTMLCanvasElement>(null)
  const skipRef = useRef<HTMLButtonElement>(null)
  const duration = Math.min(Math.max(durationSeconds || 20, 5), 30)

  // Decide whether to show (client only, after the page has painted).
  useEffect(() => {
    if (!enabled || !title) return
    const today = qatarToday()
    if (startDate && today < startDate) return
    if (endDate && today > endDate) return
    const path = window.location.pathname
    if (/^\/(ar\/)?lp(\/|$)/.test(path)) return
    if (navigator.webdriver || /bot|crawl|spider|slurp|lighthouse|headless|preview/i.test(navigator.userAgent)) return
    const key = `mnm-celebration-${startDate || today}`
    try {
      if (window.sessionStorage.getItem(key)) return
      window.sessionStorage.setItem(key, '1')
    } catch {
      // storage blocked: still show it, it just may repeat
    }
    const t = window.setTimeout(() => setOpen(true), 250)
    return () => window.clearTimeout(t)
  }, [enabled, title, startDate, endDate])

  const close = useCallback(() => {
    setClosing(true)
    window.setTimeout(() => setOpen(false), FADE_OUT_MS)
  }, [])

  // Auto close, Escape key, scroll lock, focus on Skip.
  useEffect(() => {
    if (!open) return
    const auto = window.setTimeout(close, duration * 1000 - FADE_OUT_MS)
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', onKey)
    const html = document.documentElement
    const prev = html.style.overflow
    html.style.overflow = 'hidden'
    skipRef.current?.focus({ preventScroll: true })
    return () => {
      window.clearTimeout(auto)
      window.removeEventListener('keydown', onKey)
      html.style.overflow = prev
    }
  }, [open, close, duration])

  // Flags + fireworks animation.
  useEffect(() => {
    if (!open) return
    const fc = flagsRef.current
    const wc = fireRef.current
    const fctx = fc?.getContext('2d')
    const wctx = wc?.getContext('2d')
    if (!fc || !wc || !fctx || !wctx) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let W = 0
    let H = 0
    let dpr = 1
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = window.innerWidth
      H = window.innerHeight
      for (const c of [fc, wc]) {
        c.width = Math.round(W * dpr)
        c.height = Math.round(H * dpr)
      }
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      wctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    // Flat Qatari flag texture: white band with 9 serrated points, maroon field (11:28).
    const TW = 1120
    const TH = 440
    const tex = document.createElement('canvas')
    tex.width = TW
    tex.height = TH
    const t = tex.getContext('2d')
    if (!t) return
    t.fillStyle = MAROON
    t.fillRect(0, 0, TW, TH)
    const base = TW * 0.3
    const tip = TW * 0.385
    t.fillStyle = '#ffffff'
    t.beginPath()
    t.moveTo(0, 0)
    t.lineTo(base, 0)
    for (let i = 0; i < 9; i++) {
      t.lineTo(tip, (TH * (i + 0.5)) / 9)
      t.lineTo(base, (TH * (i + 1)) / 9)
    }
    t.lineTo(0, TH)
    t.closePath()
    t.fill()

    // Each flag is drawn into a buffer as touching strips (fully opaque, so no
    // seams), shaded with one gradient, then placed with its own opacity.
    const STRIPS = 64
    const buf = document.createElement('canvas')
    const bctx = buf.getContext('2d')
    if (!bctx) return
    const drawFlag = (
      x: number, y: number, w: number, time: number,
      amp: number, speed: number, alpha: number, pole: boolean, q: number,
    ) => {
      const h = (w * 11) / 28
      const pad = amp * h + 4
      const bw = Math.ceil(w * q)
      const bh = Math.ceil((h + pad * 2) * q)
      if (buf.width < bw || buf.height < bh) {
        buf.width = Math.max(buf.width, bw)
        buf.height = Math.max(buf.height, bh)
      }
      bctx.setTransform(1, 0, 0, 1, 0, 0)
      bctx.globalCompositeOperation = 'source-over'
      bctx.clearRect(0, 0, bw + 2, bh + 2)
      bctx.setTransform(q, 0, 0, q, 0, 0)
      const sw = TW / STRIPS
      const dw = w / STRIPS
      const g = bctx.createLinearGradient(0, 0, w, 0)
      for (let i = 0; i < STRIPS; i++) {
        const u = i / STRIPS
        const ph = time * speed - u * 6.5
        bctx.drawImage(tex, i * sw, 0, sw, TH, i * dw, pad + Math.sin(ph) * amp * h * u, dw + 1.2, h)
        const shade = Math.cos(ph) * u
        g.addColorStop(u, shade > 0 ? `rgba(255,255,255,${shade * 0.14})` : `rgba(0,0,0,${-shade * 0.32})`)
      }
      bctx.globalCompositeOperation = 'source-atop'
      bctx.fillStyle = g
      bctx.fillRect(0, 0, w, h + pad * 2)

      fctx.save()
      fctx.globalAlpha = alpha
      if (pole) {
        const pg = fctx.createLinearGradient(x - 10, 0, x, 0)
        pg.addColorStop(0, '#8d8d8d')
        pg.addColorStop(0.5, '#f4f4f4')
        pg.addColorStop(1, '#9a9a9a')
        fctx.fillStyle = pg
        fctx.fillRect(x - 9, y - h * 0.12, 8, H - y + h * 0.12)
        fctx.fillStyle = '#e6b656'
        fctx.beginPath()
        fctx.arc(x - 5, y - h * 0.12, 9, 0, Math.PI * 2)
        fctx.fill()
      }
      fctx.drawImage(buf, 0, 0, bw, bh, x, y - pad, w, h + pad * 2)
      fctx.restore()
    }

    // Fireworks
    type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number }
    type Rocket = { x: number; y: number; vy: number; ty: number; pal: string[] }
    const sparks: Spark[] = []
    const rockets: Rocket[] = []
    const small = W < 700
    const launch = () => {
      rockets.push({
        x: rand(W * 0.1, W * 0.9),
        y: H + 10,
        vy: -rand(9, 12.5) * (H / 900 + 0.35),
        ty: rand(H * 0.1, H * 0.45),
        pal: PALETTES[Math.floor(Math.random() * PALETTES.length)],
      })
    }
    const burst = (r: Rocket) => {
      sparks.push({ x: r.x, y: r.y, vx: 0, vy: 0, life: 0, max: 10, color: '#fff6dc', size: small ? 16 : 26 })
      const n = small ? 60 : 96
      const ring = Math.random() < 0.3
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + rand(-0.05, 0.05)
        const s = (ring ? 5 : rand(1.2, 6.4)) * (small ? 0.8 : 1)
        sparks.push({
          x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          life: 0, max: rand(65, 110), color: r.pal[i % r.pal.length], size: rand(1.8, 3.2),
        })
      }
    }

    const t0 = performance.now()
    let last = t0
    let nextLaunch = 1800
    let raf = 0
    const frame = (now: number) => {
      const ms = now - t0
      const s = ms / 1000
      const f = Math.min((now - last) / 16.67, 3)
      last = now
      const time = reduce ? 0 : s

      // Flags layer
      fctx.clearRect(0, 0, W, H)
      const bw = Math.max(W, H * 2.6) * 1.3
      drawFlag(-bw * 0.08 - (1 - easeOut((s - 0.2) / 3)) * bw, H / 2 - (bw * 11) / 56, bw, time, 0.05, 1.1, 0.16, false, 0.5)
      const mw = Math.min(Math.max(W * 0.62, 340), 980)
      drawFlag(W * 0.45 + (1 - easeOut((s - 0.9) / 3)) * W, H * 0.06, mw, time + 1, 0.09, 1.7, 0.42, false, 1)
      const fw = Math.min(Math.max(W * 0.36, 220), 560)
      const fy = W < 700 ? H * 0.75 : H * 0.7
      drawFlag(Math.max(W * 0.05, 24), fy + (1 - easeOut((s - 1.6) / 2.6)) * H * 0.6, fw, time + 2, 0.11, 2.3, 0.95, true, dpr)

      // Fireworks layer
      if (!reduce) {
        if (ms > nextLaunch && s < duration - 3) {
          launch()
          const finale = s > duration * 0.55 && s < duration * 0.7
          nextLaunch = ms + (finale ? rand(90, 180) : rand(350, 850))
        }
        wctx.globalCompositeOperation = 'destination-out'
        wctx.fillStyle = `rgba(0,0,0,${0.12 * f})`
        wctx.fillRect(0, 0, W, H)
        wctx.globalCompositeOperation = 'lighter'
        for (let i = rockets.length - 1; i >= 0; i--) {
          const r = rockets[i]
          r.y += r.vy * f
          r.vy *= Math.pow(0.985, f)
          wctx.fillStyle = '#fff3d0'
          wctx.beginPath()
          wctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2)
          wctx.fill()
          if (r.y <= r.ty || r.vy > -1.5) {
            burst(r)
            rockets.splice(i, 1)
          }
        }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const p = sparks[i]
          p.vx *= Math.pow(0.975, f)
          p.vy = p.vy * Math.pow(0.975, f) + 0.045 * f
          p.x += p.vx * f
          p.y += p.vy * f
          p.life += f
          const k = 1 - p.life / p.max
          if (k <= 0) { sparks.splice(i, 1); continue }
          wctx.globalAlpha = k
          wctx.fillStyle = p.color
          wctx.beginPath()
          wctx.arc(p.x, p.y, p.size * (0.6 + k * 0.6), 0, Math.PI * 2)
          wctx.fill()
        }
        wctx.globalAlpha = 1
      }

      if (!reduce || s < 4.5) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [open, duration])

  if (!open || !title) return null

  const words = title.split(/\s+/).filter(Boolean)
  let letterIndex = 0

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      dir={rtl ? 'rtl' : 'ltr'}
      className={`mnm-ci fixed inset-0 z-[10000] overflow-hidden ${closing ? 'mnm-ci-out' : ''}`}
      style={{ ['--ci-dur' as string]: `${duration}s` }}
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(120% 90% at 50% 35%, #5a0f27 0%, #2a0713 55%, #12030a 100%)' }} />
      <canvas ref={flagsRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
      <canvas ref={fireRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(60% 45% at 50% 42%, rgba(30,4,14,0.72) 0%, rgba(30,4,14,0) 70%)' }} />

      <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
        {eyebrow && (
          <p className="mnm-ci-rise mb-4 text-xs font-semibold uppercase tracking-[0.35em] text-[#f2c46d] sm:text-sm" style={{ animationDelay: '2.6s' }}>
            {eyebrow}
          </p>
        )}
        <h1 className="font-black leading-[1.02] text-white" style={{ fontSize: 'clamp(2.3rem, 9.5vw, 7rem)', letterSpacing: rtl ? '0' : '0.04em' }}>
          {words.map((w, wi) => (
            <span key={wi} className="inline-block whitespace-nowrap px-[0.18em]">
              {rtl ? (
                <span className="mnm-ci-letter" style={{ animationDelay: `${3 + wi * 0.35}s` }}>{w}</span>
              ) : (
                Array.from(w).map((ch) => {
                  const d = 3 + letterIndex++ * 0.07
                  return <span key={d} className="mnm-ci-letter" style={{ animationDelay: `${d}s` }}>{ch}</span>
                })
              )}
            </span>
          ))}
        </h1>
        <div className="mnm-ci-rise my-6 h-[3px] w-40 rounded-full sm:w-56" style={{ animationDelay: '4.8s', background: 'linear-gradient(90deg, transparent, #f2c46d, #fff, #f2c46d, transparent)' }} />
        {message && (
          <p className="mnm-ci-rise max-w-xl text-base text-white/90 sm:text-xl" style={{ animationDelay: '5.4s' }}>
            {message}
          </p>
        )}
        {logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt={brandName || ''} className="mnm-ci-rise mt-10 h-10 w-auto opacity-90 sm:h-12" style={{ animationDelay: '6.4s' }} />
        )}
      </div>

      {skipLabel && (
        <button
          ref={skipRef}
          type="button"
          onClick={close}
          className="absolute top-5 z-20 rounded-full border border-white/30 bg-black/25 px-5 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-white hover:text-[#8A1538] ltr:right-5 rtl:left-5"
        >
          {skipLabel}
        </button>
      )}
      <div className="absolute bottom-0 left-0 right-0 z-20 h-1 bg-white/10">
        <div className="mnm-ci-progress h-full bg-gradient-to-r from-white via-[#f2c46d] to-white" />
      </div>
    </div>
  )
}

const CSS = `
.mnm-ci{animation:mnmCiIn .8s ease-out both}
.mnm-ci-out{animation:mnmCiOut ${FADE_OUT_MS}ms ease-in forwards}
@keyframes mnmCiIn{from{opacity:0}to{opacity:1}}
@keyframes mnmCiOut{from{opacity:1}to{opacity:0;visibility:hidden}}
.mnm-ci-letter{display:inline-block;opacity:0;transform:translateY(.5em) scale(.9);filter:blur(6px);
  animation:mnmCiLetter .7s cubic-bezier(.2,.8,.2,1) forwards;
  text-shadow:0 0 28px rgba(255,214,140,.45),0 4px 18px rgba(0,0,0,.55)}
@keyframes mnmCiLetter{to{opacity:1;transform:none;filter:none}}
.mnm-ci-rise{opacity:0;transform:translateY(14px);animation:mnmCiRise .9s ease-out forwards}
@keyframes mnmCiRise{to{opacity:1;transform:none}}
.mnm-ci-progress{width:0;animation:mnmCiBar var(--ci-dur) linear forwards}
@keyframes mnmCiBar{to{width:100%}}
@media (prefers-reduced-motion:reduce){
  .mnm-ci-letter,.mnm-ci-rise{animation-duration:.01s;animation-delay:0s!important}
}
`
