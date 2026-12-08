import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  CheckCircle2,
  ChefHat,
  CircleHelp,
  Database,
  Download,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react'
import FoodManager from './components/FoodManager'
import FoodWheel from './components/FoodWheel'
import HowItWorksModal from './components/HowItWorksModal'
import HistoryCalendar from './components/HistoryCalendar'
import ResultModal from './components/ResultModal'
import SessionControls from './components/SessionControls'
import DataTools from './components/DataTools'
import {
  addPickLog,
  deletePickLog,
  getDatabase,
  getFoods,
  getPickLogs,
  getSessions,
} from './lib/database'
import { getAvailability } from './lib/domain'
import { useAppStore } from './state/appStore'
import './App.css'

function getErrorMessage(error) {
  return error instanceof Error ? error.message : 'Terjadi kesalahan yang tidak diketahui.'
}

export default function App() {
  const queryClient = useQueryClient()
  const activeSessionId = useAppStore((state) => state.activeSessionId)
  const setActiveSessionId = useAppStore((state) => state.setActiveSessionId)
  const [filterState, setFilterState] = useState({ sessionId: null, category: '' })
  const [storageIssue, setStorageIssue] = useState('')
  const [result, setResult] = useState(null)
  const [spinRequest, setSpinRequest] = useState(0)
  const [toast, setToast] = useState(null)
  const [installPrompt, setInstallPrompt] = useState(null)
  const [isOnline, setIsOnline] = useState(() => navigator.onLine)
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false)

  const sessionsQuery = useQuery({
    queryKey: ['sessions'],
    queryFn: getSessions,
    staleTime: Infinity,
    retry: false,
  })
  const sessions = useMemo(() => sessionsQuery.data ?? [], [sessionsQuery.data])

  useEffect(() => {
    if (sessions.length && !sessions.some((session) => session.id === activeSessionId)) {
      setActiveSessionId(sessions[0].id)
    } else if (!sessions.length && activeSessionId) {
      setActiveSessionId(null)
    }
  }, [activeSessionId, sessions, setActiveSessionId])

  const currentSession = sessions.find((session) => session.id === activeSessionId) ?? null
  const foodsQuery = useQuery({
    queryKey: ['foods', currentSession?.id],
    queryFn: () => getFoods(currentSession.id),
    enabled: Boolean(currentSession),
    staleTime: Infinity,
    retry: false,
  })
  const logsQuery = useQuery({
    queryKey: ['pick-logs', currentSession?.id],
    queryFn: () => getPickLogs(currentSession.id),
    enabled: Boolean(currentSession),
    staleTime: Infinity,
    retry: false,
  })
  const foods = useMemo(() => foodsQuery.data ?? [], [foodsQuery.data])
  const pickLogs = logsQuery.data ?? []
  const categoryFilter = filterState.sessionId === currentSession?.id ? filterState.category : ''

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type })
  }, [])
  const closeHowItWorks = useCallback(() => setIsHowItWorksOpen(false), [])

  useEffect(() => {
    if (!toast) {
      return undefined
    }
    const timeout = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timeout)
  }, [toast])

  useEffect(() => {
    function captureInstallPrompt(event) {
      event.preventDefault()
      setInstallPrompt(event)
    }

    function handleInstalled() {
      setInstallPrompt(null)
      notify('Makan Apa berhasil dipasang di perangkat.')
    }

    function handleOnline() {
      setIsOnline(true)
    }

    function handleOffline() {
      setIsOnline(false)
    }

    window.addEventListener('beforeinstallprompt', captureInstallPrompt)
    window.addEventListener('appinstalled', handleInstalled)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('beforeinstallprompt', captureInstallPrompt)
      window.removeEventListener('appinstalled', handleInstalled)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [notify])

  async function refreshAll() {
    setStorageIssue('')
    setResult(null)
    await queryClient.invalidateQueries({ queryKey: ['sessions'] })
    await queryClient.invalidateQueries({ queryKey: ['foods'] })
    await queryClient.invalidateQueries({ queryKey: ['pick-logs'] })
  }

  const reportError = useCallback((error) => {
    const message = getErrorMessage(error)
    setStorageIssue(message)
    notify(message, 'error')
  }, [notify])

  function selectSession(id) {
    setResult(null)
    setActiveSessionId(id)
  }

  useEffect(() => {
    let cancelled = false
    const subscriptions = []

    getDatabase()
      .then((database) => {
        if (cancelled) {
          return
        }
        subscriptions.push(
          database.sessions.$.subscribe(() => {
            void queryClient.invalidateQueries({ queryKey: ['sessions'] })
          }),
          database.foods.$.subscribe(() => {
            void queryClient.invalidateQueries({ queryKey: ['foods'] })
          }),
          database.pickLogs.$.subscribe(() => {
            void queryClient.invalidateQueries({ queryKey: ['pick-logs'] })
          }),
        )
      })
      .catch((error) => {
        if (!cancelled) {
          reportError(error)
        }
      })

    return () => {
      cancelled = true
      subscriptions.forEach((subscription) => subscription.unsubscribe())
    }
  }, [queryClient, reportError])

  const filteredFoods = useMemo(
    () => foods.filter((food) => !categoryFilter || food.category === categoryFilter),
    [categoryFilter, foods],
  )
  const activeFoods = filteredFoods.filter((food) => food.isActive)
  const eligibleFoods = currentSession
    ? activeFoods.filter((food) => getAvailability(food, pickLogs, currentSession).eligible)
    : []
  const cooldownActiveCount = activeFoods.length - eligibleFoods.length
  const nextAvailableAt = currentSession
    ? activeFoods
      .map((food) => getAvailability(food, pickLogs, currentSession).availableAt)
      .filter(Boolean)
      .sort((a, b) => a - b)[0] ?? null
    : null

  async function savePick(food) {
    if (!currentSession) {
      return
    }
    const log = await addPickLog(currentSession.id, food)
    await queryClient.invalidateQueries({ queryKey: ['pick-logs', currentSession.id] })
    setResult({ food, logId: log.id, sessionId: currentSession.id, sessionName: currentSession.name })
  }

  const activeResult = result?.sessionId === currentSession?.id ? result : null

  async function undoPick() {
    if (!activeResult) {
      return
    }
    try {
      await deletePickLog(activeResult.logId)
      setResult(null)
      await queryClient.invalidateQueries({ queryKey: ['pick-logs', currentSession?.id] })
    } catch (error) {
      reportError(error)
    }
  }

  async function spinAgain() {
    setResult(null)
    try {
      await queryClient.invalidateQueries({ queryKey: ['pick-logs', currentSession?.id] })
      setSpinRequest((request) => request + 1)
    } catch (error) {
      reportError(error)
    }
  }

  async function promptInstall() {
    if (!installPrompt) {
      return
    }
    try {
      await installPrompt.prompt()
      const choice = await installPrompt.userChoice
      if (choice.outcome === 'accepted') {
        notify('Makan Apa berhasil dipasang.')
      }
    } catch (error) {
      notify(getErrorMessage(error), 'error')
    } finally {
      setInstallPrompt(null)
    }
  }

  if (sessionsQuery.isLoading) {
    return (
      <main className="app-loading">
        <span className="loading-mark"><ChefHat size={22} /></span>
        <p>Menyiapkan meja makan...</p>
      </main>
    )
  }

  if (sessionsQuery.isError) {
    return (
      <main className="fatal-error">
        <AlertCircle size={30} />
        <h1>Data lokal belum bisa dibuka</h1>
        <p>{getErrorMessage(sessionsQuery.error)}</p>
        <button className="button button-primary" type="button" onClick={() => sessionsQuery.refetch()}>
          <RefreshCw size={16} /> Coba lagi
        </button>
      </main>
    )
  }

  const queryError = foodsQuery.error ?? logsQuery.error

  return (
    <div className="app-shell min-h-screen bg-[#f7f4ed]">
      <header className="topbar sticky top-0 z-10">
        <a className="brand" href="#" aria-label="Makan Apa, beranda">
          <span className="brand-mark"><ChefHat size={19} strokeWidth={2.2} /></span>
          <span>makan<span className="brand-dot">.</span>apa</span>
        </a>
        <div className="topbar-right">
          <span className={`local-status${isOnline ? '' : ' offline'}`}>
            <i /> {isOnline ? 'Tersimpan di perangkat' : 'Offline · data lokal'}
          </span>
          <button
            type="button"
            className="help-link help-button"
            onClick={() => setIsHowItWorksOpen(true)}
            aria-haspopup="dialog"
          >
            <CircleHelp size={17} /> Cara kerja
          </button>
          {installPrompt && (
            <button type="button" className="button button-quiet pwa-install-button" onClick={promptInstall}>
              <Download size={15} /> Pasang aplikasi
            </button>
          )}
        </div>
      </header>

      <main className="app-content">
        {(storageIssue || queryError) && (
          <div className="storage-alert" role="alert">
            <AlertCircle size={18} />
            <div>
              <strong>Perubahan belum tersimpan</strong>
              <p>{storageIssue || getErrorMessage(queryError)}</p>
            </div>
            <button type="button" className="icon-button" onClick={() => {
              setStorageIssue('')
              void refreshAll()
            }} aria-label="Coba muat ulang data">
              <RefreshCw size={16} />
            </button>
          </div>
        )}

        <section className="welcome-row">
          <div>
            <span className="eyebrow"><Sparkles size={13} /> KEPUTUSAN MAKAN JADI MUDAH</span>
            <h1>Kalau bingung,<br className="mobile-break" /> putar saja.</h1>
            <p className="welcome-copy">
              Terlalu banyak pilihan? Biar roda kecil ini yang menentukan.
            </p>
          </div>
          <div className="welcome-sticker" aria-hidden="true">
            <span>🍜</span>
            <small>enak<br />terus!</small>
          </div>
        </section>

        <div className="workspace-grid">
          <aside className="sidebar">
            <SessionControls
              sessions={sessions}
              currentSession={currentSession}
              onSelect={selectSession}
              onChanged={refreshAll}
              onNotify={notify}
              onError={reportError}
            />
            <section className="tip-card" id="privasi-lokal">
              <div className="tip-icon"><Database size={16} /></div>
              <div>
                <strong>Privat & tersimpan lokal</strong>
                <p>Daftar dan riwayat makan hanya tersimpan di browser ini.</p>
              </div>
            </section>
          </aside>

          <div className="main-column">
            <FoodWheel
              foods={eligibleFoods}
              overrideFoods={activeFoods}
              cooldownActiveCount={cooldownActiveCount}
              nextAvailableAt={nextAvailableAt}
              spinRequest={spinRequest}
              onPick={savePick}
              onError={reportError}
            />

            {currentSession && (
              <FoodManager
                session={currentSession}
                foods={foods}
                pickLogs={pickLogs}
                categoryFilter={categoryFilter}
                onCategoryFilter={(category) => setFilterState({ sessionId: currentSession.id, category })}
                onChanged={refreshAll}
                onError={reportError}
              />
            )}
            {currentSession && (
              <HistoryCalendar pickLogs={pickLogs} />
            )}
          </div>
        </div>

        <DataTools onChanged={refreshAll} onError={reportError} />
        <footer className="app-footer">
          <span>Dibuat dengan <span aria-label="cinta">♥</span> dan sedikit keberuntungan.</span>
          <span>Menu hari ini? <strong>Sudah ada jawabannya.</strong></span>
        </footer>
      </main>

      {toast && (
        <div
          className={`fixed right-4 top-4 z-50 flex max-w-[min(92vw,26rem)] items-start gap-3 rounded-xl border p-4 shadow-xl ${
            toast.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
          role={toast.type === 'error' ? 'alert' : 'status'}
          aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
        >
          {toast.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <p className="flex-1 text-sm font-medium">{toast.message}</p>
          <button
            type="button"
            className="rounded-md p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <ResultModal
        result={activeResult}
        onClose={() => setResult(null)}
        onSpinAgain={spinAgain}
        onUndo={undoPick}
      />
      {isHowItWorksOpen && <HowItWorksModal onClose={closeHowItWorks} />}
    </div>
  )
}
