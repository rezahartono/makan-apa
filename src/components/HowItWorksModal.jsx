import { useEffect, useRef } from 'react'
import { BookOpen, Check, X } from 'lucide-react'

const steps = [
  {
    title: 'Pilih sesi dan makanan',
    description: 'Buat sesi untuk waktu makan yang berbeda, lalu isi daftar makanan favoritmu.',
  },
  {
    title: 'Atur aturan pilihan',
    description: 'Gunakan kategori, bobot peluang, dan cooldown agar menu lebih bervariasi.',
  },
  {
    title: 'Putar rodanya',
    description: 'Tekan “Putar sekarang”. Hasil akan tercatat di riwayat sesi dan muncul dengan perayaan.',
  },
  {
    title: 'Data tetap milikmu',
    description: 'Sesi dan riwayat tersimpan di perangkat. Ekspor JSON untuk membuat cadangan.',
  },
]

export default function HowItWorksModal({ onClose }) {
  const dialogRef = useRef(null)
  const closeButtonRef = useRef(null)

  useEffect(() => {
    const previousFocus = document.activeElement
    const root = document.documentElement
    const previousRootOverflow = root.style.overflow
    const previousBodyOverflow = document.body.style.overflow
    root.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
        return
      }

      if (event.key !== 'Tab') {
        return
      }

      const focusable = dialogRef.current?.querySelectorAll('button:not([disabled])')
      if (!focusable?.length) {
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      root.style.overflow = previousRootOverflow
      document.body.style.overflow = previousBodyOverflow
      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus()
      }
    }
  }, [onClose])

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <section
        className="result-modal how-it-works-modal"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-it-works-title"
        aria-describedby="how-it-works-description"
      >
        <button
          ref={closeButtonRef}
          className="modal-close icon-button"
          type="button"
          onClick={onClose}
          aria-label="Tutup cara kerja"
        >
          <X size={19} />
        </button>
        <div className="result-icon"><BookOpen size={23} /></div>
        <span className="eyebrow">4 LANGKAH MUDAH</span>
        <h2 id="how-it-works-title">Cara kerja Makan Apa</h2>
        <p id="how-it-works-description" className="how-it-works-intro">
          Biar keputusan makan harian terasa lebih gampang.
        </p>
        <ol className="how-it-works-steps">
          {steps.map((step, index) => (
            <li key={step.title}>
              <span className="how-step-number" aria-hidden="true">{index + 1}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
              {index === steps.length - 1 && <Check className="how-step-check" size={17} aria-hidden="true" />}
            </li>
          ))}
        </ol>
        <button type="button" className="button button-primary how-it-works-close" onClick={onClose}>
          Oke, mengerti
        </button>
      </section>
    </div>
  )
}
