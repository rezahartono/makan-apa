import { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { exportData, importData } from '../lib/database'
import { backupSchema } from '../lib/validation'

export default function DataTools({ onChanged, onError }) {
  const fileInput = useRef(null)
  const [busy, setBusy] = useState(false)

  async function downloadBackup() {
    setBusy(true)
    try {
      const data = await exportData()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `makan-apa-backup-${new Date().toISOString().slice(0, 10)}.json`
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      onError(error)
    } finally {
      setBusy(false)
    }
  }

  async function restoreBackup(event) {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }
    setBusy(true)
    try {
      const parsed = JSON.parse(await file.text())
      const validation = backupSchema.safeParse(parsed)
      if (!validation.success) {
        throw new Error(`File backup tidak valid: ${validation.error.issues[0]?.message ?? 'format tidak dikenali'}`)
      }
      if (!window.confirm('Pulihkan backup? Data lokal saat ini akan diganti.')) {
        return
      }
      await importData(validation.data)
      await onChanged()
    } catch (error) {
      onError(error)
    } finally {
      setBusy(false)
      event.target.value = ''
    }
  }

  return (
    <section className="data-tools" aria-label="Backup data">
      <div>
        <strong>Data tersimpan di perangkat ini</strong>
        <span>Backup rutin agar daftar dan riwayat tetap aman.</span>
      </div>
      <div className="data-tool-actions">
        <button type="button" className="button button-quiet" onClick={downloadBackup} disabled={busy}>
          <Download size={15} /> Ekspor JSON
        </button>
        <button type="button" className="button button-quiet" onClick={() => fileInput.current?.click()} disabled={busy}>
          <Upload size={15} /> Impor JSON
        </button>
        <input ref={fileInput} type="file" accept="application/json,.json" onChange={restoreBackup} hidden />
      </div>
    </section>
  )
}
