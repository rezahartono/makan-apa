import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Copy, Plus, Trash2 } from 'lucide-react'
import { addSession, deleteSession, duplicateSession, updateSession } from '../lib/database'
import { sessionFormSchema } from '../lib/validation'

const emptySession = {
  name: '',
  cooldownDays: 0,
  cooldownHours: 0,
  preventSameDay: true,
}

function isDuplicateName(name, sessions, exceptId) {
  const normalized = name.trim().toLocaleLowerCase()
  return sessions.some(
    (session) =>
      session.id !== exceptId &&
      session.name.trim().toLocaleLowerCase() === normalized,
  )
}

export default function SessionControls({
  sessions,
  currentSession,
  onSelect,
  onChanged,
  onNotify,
  onError,
}) {
  const [creating, setCreating] = useState(false)
  const form = useForm({
    resolver: zodResolver(sessionFormSchema),
    defaultValues: emptySession,
  })
  const { reset } = form

  useEffect(() => {
    if (!creating) {
      reset(currentSession ? {
        name: currentSession.name,
        cooldownDays: currentSession.cooldownDays,
        cooldownHours: currentSession.cooldownHours,
        preventSameDay: currentSession.preventSameDay,
      } : emptySession)
    }
  }, [currentSession, creating, reset])

  async function save(values) {
    const currentId = creating ? undefined : currentSession?.id
    if (isDuplicateName(values.name, sessions, currentId)) {
      form.setError('name', { message: 'Nama sesi sudah digunakan.' })
      onNotify('Nama sesi sudah digunakan. Pilih nama yang berbeda.', 'error')
      return
    }

    try {
      if (creating) {
        const session = await addSession(values)
        onSelect(session.id)
        setCreating(false)
        await onChanged()
        onNotify(`Sesi "${session.name}" berhasil dibuat dengan 5 makanan awal.`)
      } else if (currentSession) {
        await updateSession(currentSession.id, values)
        await onChanged()
        onNotify(`Pengaturan sesi "${values.name}" berhasil disimpan.`)
      }
    } catch (error) {
      onError(error)
    }
  }

  async function duplicateCurrent() {
    if (!currentSession) {
      return
    }
    let copyName = `${currentSession.name} (salinan)`
    let suffix = 2
    while (isDuplicateName(copyName, sessions)) {
      copyName = `${currentSession.name} (salinan ${suffix})`
      suffix += 1
    }

    try {
      const copy = await duplicateSession(currentSession, copyName)
      await onChanged()
      onSelect(copy.id)
      onNotify(`Sesi "${copy.name}" berhasil digandakan.`)
    } catch (error) {
      onError(error)
    }
  }

  async function removeCurrent() {
    if (!currentSession || !window.confirm(`Hapus sesi "${currentSession.name}" beserta makanannya?`)) {
      return
    }

    try {
      await deleteSession(currentSession.id)
      const nextSession = sessions.find((session) => session.id !== currentSession.id)
      onSelect(nextSession?.id ?? null)
      await onChanged()
      onNotify(`Sesi "${currentSession.name}" berhasil dihapus.`)
    } catch (error) {
      onError(error)
    }
  }

  function startCreating() {
    setCreating(true)
    reset(emptySession)
  }

  function cancelCreating() {
    setCreating(false)
    reset(currentSession ? {
      name: currentSession.name,
      cooldownDays: currentSession.cooldownDays,
      cooldownHours: currentSession.cooldownHours,
      preventSameDay: currentSession.preventSameDay,
    } : emptySession)
  }

  return (
    <section className="panel session-panel" aria-labelledby="session-heading">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">RUANG PILIHAN</span>
          <h2 id="session-heading">Sesi makan</h2>
        </div>
        {!creating && (
          <button className="icon-button" type="button" onClick={startCreating} aria-label="Buat sesi baru">
            <Plus size={19} />
          </button>
        )}
      </div>

      {sessions.length > 0 && !creating && (
        <label className="field-label" htmlFor="active-session">Pilih sesi</label>
      )}
      {sessions.length > 0 && !creating && (
        <select
          id="active-session"
          className="input session-select"
          value={currentSession?.id ?? ''}
          onChange={(event) => onSelect(event.target.value)}
        >
          {sessions.map((session) => (
            <option value={session.id} key={session.id}>{session.name}</option>
          ))}
        </select>
      )}

      {(creating || currentSession) ? (
        <form
          className="session-form"
          onSubmit={form.handleSubmit(save, () => onNotify('Periksa kembali nama dan pengaturan sesi.', 'error'))}
        >
          <label className="field-label" htmlFor="session-name">
            {creating ? 'Nama sesi baru' : 'Nama sesi'}
          </label>
          <input
            id="session-name"
            className="input"
            placeholder="Contoh: Makan siang kantor"
            maxLength={40}
            {...form.register('name')}
          />
          {form.formState.errors.name && <span className="field-error">{form.formState.errors.name.message}</span>}

          <div className="cooldown-fields">
            <label>
              <span className="field-label">Jeda (hari)</span>
              <input className="input" type="number" min="0" max="3650" {...form.register('cooldownDays')} />
            </label>
            <label>
              <span className="field-label">Jeda (jam)</span>
              <input className="input" type="number" min="0" max="87600" {...form.register('cooldownHours')} />
            </label>
          </div>
          <p className="field-hint">Jika keduanya diisi, durasi yang lebih lama berlaku.</p>

          <label className="check-row">
            <input type="checkbox" {...form.register('preventSameDay')} />
            <span>Jangan ulangi pilihan di hari yang sama</span>
          </label>

          <div className="form-actions">
            <button type="submit" className="button button-primary">
              {creating ? 'Buat sesi' : 'Simpan pengaturan'}
            </button>
            {creating && <button type="button" className="button button-quiet" onClick={cancelCreating}>Batal</button>}
          </div>
          {!creating && (
            <div className="session-actions">
              <button type="button" className="text-button" onClick={duplicateCurrent}>
                <Copy size={15} /> Gandakan
              </button>
              <button type="button" className="text-button text-danger" onClick={removeCurrent}>
                <Trash2 size={15} /> Hapus sesi
              </button>
            </div>
          )}
        </form>
      ) : (
        <div className="empty-note">
          <p>Belum ada sesi. Buat sesi untuk mulai menyusun pilihan.</p>
          <button type="button" className="button button-primary" onClick={startCreating}>
            <Plus size={16} /> Buat sesi pertama
          </button>
        </div>
      )}
    </section>
  )
}
