import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { RotateCw, Sparkles } from 'lucide-react'
import { getWheelRotationTarget, getWheelSegments, weightedPick } from '../lib/domain'

const colors = ['#fa826f', '#f4b740', '#72b8a4', '#8e91d6', '#e88aab', '#5f9ec4', '#d2a35a', '#8bbf63']

export default function FoodWheel({
  foods,
  overrideFoods,
  cooldownActiveCount,
  nextAvailableAt,
  spinRequest,
  onPick,
  onError,
}) {
  const [rotation, setRotation] = useState(0)
  const [isSpinning, setIsSpinning] = useState(false)
  const [spinFoods, setSpinFoods] = useState(null)
  const timer = useRef(null)
  const lastSpinRequest = useRef(0)
  const wheelFoods = isSpinning ? spinFoods ?? foods : foods
  const segments = useMemo(() => getWheelSegments(wheelFoods), [wheelFoods])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const spin = useCallback(async (ignoreCooldown = false) => {
    const choices = ignoreCooldown ? overrideFoods : foods
    if (isSpinning || !choices.length) {
      return
    }
    const spinSegments = getWheelSegments(choices)
    const winner = weightedPick(choices)
    const segment = spinSegments.find((item) => item.food.id === winner.id)
    const nextRotation = getWheelRotationTarget(rotation, segment.middleAngle)
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const duration = reduceMotion ? 300 : 5200
    setSpinFoods(choices)
    setIsSpinning(true)
    setRotation(nextRotation)

    timer.current = window.setTimeout(async () => {
      setIsSpinning(false)
      try {
        await onPick(winner)
      } catch (error) {
        onError(error)
      }
    }, duration)
  }, [foods, isSpinning, onError, onPick, overrideFoods, rotation])

  useEffect(() => {
    if (spinRequest > lastSpinRequest.current) {
      lastSpinRequest.current = spinRequest
      void spin()
    }
  }, [spin, spinRequest])

  const gradient = segments.length
    ? `conic-gradient(${segments.map((segment, index) => (
      `${colors[index % colors.length]} ${segment.startAngle}deg ${segment.endAngle}deg`
    )).join(', ')})`
    : 'conic-gradient(#f4eee5 0deg 360deg)'

  return (
    <section className="wheel-section" aria-labelledby="wheel-title">
      <div className="wheel-intro">
        <span className="eyebrow">BIARKAN KEBERUNTUNGAN MEMILIH</span>
        <h2 id="wheel-title">Hari ini makan apa?</h2>
        <p>Putar roda, temukan menu yang bikin hari lebih seru.</p>
      </div>
      <div className="wheel-stage">
        <span className="wheel-pointer" aria-hidden="true" />
        <div className="wheel-frame">
          <div
            className={`wheel-disc${isSpinning ? ' spinning' : ''}`}
            style={{ background: gradient, transform: `rotate(${rotation}deg)` }}
            aria-label={`${wheelFoods.length} pilihan makanan pada roda`}
            role="img"
          >
            {segments.map((segment) => (
              <span
                className="wheel-label"
                key={segment.food.id}
                style={{
                  transform: `rotate(${segment.middleAngle}deg) translateY(-${Math.min(148, Math.max(75, 120 - foods.length * 2))}px) rotate(${-segment.middleAngle}deg)`,
                }}
              >
                <span className="wheel-label-text">{segment.food.name}</span>
              </span>
            ))}
            <span className="wheel-center" aria-hidden="true">
              <span className="wheel-center-dot" />
            </span>
          </div>
        </div>
      </div>

      {foods.length ? (
        <div className="spin-controls">
          <button type="button" className="spin-button" onClick={() => spin()} disabled={isSpinning}>
            {isSpinning ? <Sparkles size={20} /> : <RotateCw size={20} />}
            {isSpinning ? 'Memutar...' : 'Putar sekarang'}
          </button>
          {cooldownActiveCount > 0 && (
            <p className="wheel-subtext">Pilihan tersedia sudah disaring berdasarkan cooldown.</p>
          )}
        </div>
      ) : cooldownActiveCount > 0 ? (
        <div className="wheel-empty">
          <p>Semua pilihan sedang beristirahat sebentar.</p>
          <span>
            {nextAvailableAt
              ? `Yang terdekat tersedia ${nextAvailableAt.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}.`
              : 'Ubah filter kategori atau atur ulang cooldown untuk memutar.'}
          </span>
          <button type="button" className="button button-outline" onClick={() => spin(true)} disabled={isSpinning || !overrideFoods.length}>
            <RotateCw size={16} /> Lewati cooldown sekali
          </button>
          <small>Pilihan tetap dicatat di riwayat.</small>
        </div>
      ) : (
        <div className="wheel-empty">
          <p>Belum ada pilihan untuk diputar.</p>
          <span>Tambahkan makanan atau ubah filter kategori di daftar.</span>
        </div>
      )}
      <div className="wheel-footnote">
        <span className="wheel-legend-dot" /> Bobot dan jeda pilihan berlaku
      </div>
    </section>
  )
}
