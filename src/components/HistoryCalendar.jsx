import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { getLocalDateKey } from '../lib/domain'

const weekdayNames = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

export default function HistoryCalendar({ pickLogs }) {
  const now = new Date()
  const [month, setMonth] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1))
  const [selectedDate, setSelectedDate] = useState(getLocalDateKey(now))
  const days = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1)
    const offset = (first.getDay() + 6) % 7
    const start = new Date(first)
    start.setDate(first.getDate() - offset)
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start)
      date.setDate(start.getDate() + index)
      return date
    })
  }, [month])

  const logsByDate = useMemo(() => {
    const grouped = new Map()
    for (const log of pickLogs) {
      const key = getLocalDateKey(log.pickedAt)
      grouped.set(key, [...(grouped.get(key) ?? []), log])
    }
    return grouped
  }, [pickLogs])
  const selectedLogs = logsByDate.get(selectedDate) ?? []

  function changeMonth(amount) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1))
  }

  return (
    <section className="panel history-panel" aria-labelledby="history-heading">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">JEJAK KULINER</span>
          <h2 id="history-heading">Riwayat pilihan</h2>
        </div>
        <div className="month-controls">
          <button type="button" className="icon-button small" onClick={() => changeMonth(-1)} aria-label="Bulan sebelumnya">
            <ChevronLeft size={17} />
          </button>
          <strong>{month.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</strong>
          <button type="button" className="icon-button small" onClick={() => changeMonth(1)} aria-label="Bulan berikutnya">
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      <div className="calendar-grid" role="grid" aria-label="Kalender riwayat spin">
        {weekdayNames.map((day) => <span className="calendar-weekday" key={day}>{day}</span>)}
        {days.map((date) => {
          const dateKey = getLocalDateKey(date)
          const hasLogs = logsByDate.has(dateKey)
          const isCurrentMonth = date.getMonth() === month.getMonth()
          return (
            <button
              type="button"
              role="gridcell"
              key={dateKey}
              className={`calendar-day${isCurrentMonth ? '' : ' other-month'}${hasLogs ? ' has-log' : ''}${dateKey === selectedDate ? ' selected' : ''}`}
              onClick={() => setSelectedDate(dateKey)}
              aria-label={`${date.toLocaleDateString('id-ID')}${hasLogs ? `, ${logsByDate.get(dateKey).length} pilihan` : ''}`}
              aria-pressed={dateKey === selectedDate}
            >
              {date.getDate()}
              {hasLogs && <i />}
            </button>
          )
        })}
      </div>

      <div className="history-day">
        <h3>{new Date(`${selectedDate}T12:00:00`).toLocaleDateString('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })}</h3>
        {selectedLogs.length ? (
          <ul className="history-list">
            {selectedLogs.map((log) => (
              <li key={log.id}>
                <span className="history-dot" />
                <strong>{log.foodNameSnapshot}</strong>
                {log.categorySnapshot && <span className="category-tag">{log.categorySnapshot}</span>}
                <time dateTime={log.pickedAt}>{new Date(log.pickedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="field-hint">Belum ada pilihan di tanggal ini.</p>
        )}
      </div>
    </section>
  )
}
