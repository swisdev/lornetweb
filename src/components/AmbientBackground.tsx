import { useEffect, useRef } from 'react'

/**
 * Subtle, GPU-accelerated ambient background with drifting mesh orbs,
 * fine dot lattice, optical grain texture, and a faint mouse-reactive spotlight.
 */
export function AmbientBackground() {
  const spotlightRef = useRef<HTMLDivElement>(null)
  const parallaxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    if (prefersReduced) return

    let targetX = window.innerWidth * 0.5
    let targetY = window.innerHeight * 0.25
    let currentX = targetX
    let currentY = targetY
    let rafId = 0

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX
      targetY = e.clientY
    }

    const animate = () => {
      currentX += (targetX - currentX) * 0.08
      currentY += (targetY - currentY) * 0.08

      if (spotlightRef.current) {
        spotlightRef.current.style.background = `radial-gradient(640px circle at ${currentX.toFixed(1)}px ${currentY.toFixed(1)}px, rgba(148, 163, 255, 0.095), rgba(56, 189, 248, 0.04) 36%, transparent 72%)`
      }

      if (parallaxRef.current) {
        const px = (currentX / window.innerWidth - 0.5) * -22
        const py = (currentY / window.innerHeight - 0.5) * -18
        parallaxRef.current.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`
      }

      rafId = window.requestAnimationFrame(animate)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    rafId = window.requestAnimationFrame(animate)

    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#070a10]"
    >
      {/* Subtle depth vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 85% 55% at 50% -12%, rgba(79, 70, 229, 0.2), transparent 62%), radial-gradient(ellipse 65% 45% at 88% 92%, rgba(14, 116, 144, 0.14), transparent 65%), linear-gradient(180deg, #090d16 0%, #070a10 55%, #06080e 100%)',
        }}
      />

      {/* Parallax drifting mesh orbs */}
      <div ref={parallaxRef} className="absolute inset-0 will-change-transform">
        <div
          className="animate-orb-a absolute -top-28 left-[12%] h-[420px] w-[420px] rounded-full blur-[110px]"
          style={{
            background:
              'radial-gradient(circle, rgba(99, 102, 241, 0.26) 0%, rgba(67, 56, 202, 0.08) 55%, transparent 78%)',
          }}
        />
        <div
          className="animate-orb-b absolute top-[18%] -right-24 h-[460px] w-[460px] rounded-full blur-[120px]"
          style={{
            background:
              'radial-gradient(circle, rgba(56, 189, 248, 0.17) 0%, rgba(14, 116, 144, 0.07) 58%, transparent 80%)',
          }}
        />
        <div
          className="animate-orb-c absolute bottom-[-8%] left-[28%] h-[380px] w-[520px] rounded-full blur-[125px]"
          style={{
            background:
              'radial-gradient(circle, rgba(203, 213, 225, 0.11) 0%, rgba(99, 102, 241, 0.08) 45%, transparent 78%)',
          }}
        />
      </div>

      {/* Mouse-reactive spotlight */}
      <div
        ref={spotlightRef}
        className="absolute inset-0 transition-opacity duration-500"
      />

      {/* Faint architectural dot grid */}
      <div className="ambient-grid absolute inset-0 opacity-70" />

      {/* Optical film grain for realistic glass refraction */}
      <div className="noise-overlay absolute inset-0" />
    </div>
  )
}
