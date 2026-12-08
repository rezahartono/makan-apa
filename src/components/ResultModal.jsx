import { PartyPopper, RotateCw, Undo2, X } from 'lucide-react'

export default function ResultModal({ result, onClose, onSpinAgain, onUndo }) {
  if (!result) {
    return null
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) {
        onClose()
      }
    }}>
      <div className="result-modal" role="dialog" aria-modal="true" aria-labelledby="result-title">
        <button className="modal-close icon-button" type="button" onClick={onClose} aria-label="Tutup hasil">
          <X size={19} />
        </button>
        <div className="celebration-confetti" aria-hidden="true">
          {Array.from({ length: 42 }, (_, index) => (
            <i
              key={index}
              style={{
                '--confetti-x': `${(index * 47 + 13) % 100}%`,
                '--confetti-delay': `${(index % 9) * -0.13}s`,
                '--confetti-color': ['#f19a68', '#89bda6', '#d79abe', '#f1c95d', '#888fd0'][index % 5],
                '--confetti-rotate': `${(index * 73) % 360}deg`,
              }}
            />
          ))}
        </div>
        <div className="result-icon"><PartyPopper size={24} /></div>
        <span className="eyebrow">HASIL PUTARANMU</span>
        <h2 id="result-title">{result.food.name}</h2>
        {result.food.category && <span className="result-category">{result.food.category}</span>}
        {result.food.note && <p className="result-note">{result.food.note}</p>}
        <p className="result-session">Pilihan dari sesi <strong>{result.sessionName}</strong></p>
        <div className="result-actions">
          <button type="button" className="button button-primary" onClick={onClose}>Sip, makan ini!</button>
          <button type="button" className="button button-outline" onClick={onSpinAgain}>
            <RotateCw size={16} /> Putar lagi
          </button>
          <button type="button" className="text-button undo-choice" onClick={onUndo}>
            <Undo2 size={15} /> Batalkan pilihan ini
          </button>
        </div>
      </div>
    </div>
  )
}
