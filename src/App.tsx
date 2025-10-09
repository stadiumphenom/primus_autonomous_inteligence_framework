import { useState, useEffect } from 'react'
import { supabase, Case } from './supabase'
import TopNav from './components/TopNav'
import Sidebar from './components/Sidebar'
import MainContent from './components/MainContent'
import CommandPalette from './components/CommandPalette'
import CommandBar from './components/CommandBar'
import ConfirmModal from './components/ConfirmModal'
import Auth from './components/Auth'
import { runSystemVerification, logVerificationResults } from './services/verifier'
import { analyzeCase, generateReport, exportData } from './services/api'
import { runSimulation } from './services/simulation'
import './styles/App.css'

function App() {
  const [user, setUser] = useState<any>(null)
  const [selectedCase, setSelectedCase] = useState<Case | null>(null)
  const [showCommandPalette, setShowCommandPalette] = useState(false)
  const [startWithNewCase, setStartWithNewCase] = useState(false)
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null)
  const [simulating, setSimulating] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [confirmModal, setConfirmModal] = useState<{title: string, message: string, action: () => void} | null>(null)

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({message, type})
    setTimeout(() => setToast(null), 3000)
  }

  const refreshData = () => {
    setSelectedCase(prev => prev ? {...prev} : null)
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)

      if (session?.user) {
        setTimeout(async () => {
          const results = await runSystemVerification();
          await logVerificationResults(results);
          console.log('PRIMUS system verification completed:', results);
        }, 2000);
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setStartWithNewCase(false)
        setShowCommandPalette(true)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  if (!user) {
    return <Auth />
  }

  const handleAnalyze = async () => {
    if (!selectedCase) return
    setAnalyzing(true)
    try {
      await analyzeCase(selectedCase.id)
      showToast('Analysis completed successfully')
      refreshData()
    } catch (error: any) {
      showToast(`Analysis failed: ${error.message}`, 'error')
    } finally {
      setAnalyzing(false)
    }
  }

  const handleSimulate = async () => {
    if (!selectedCase) return
    setSimulating(true)
    try {
      await runSimulation(selectedCase.id)
      showToast('ROSE simulation completed successfully')
      refreshData()
    } catch (error: any) {
      showToast(`Simulation failed: ${error.message}`, 'error')
    } finally {
      setSimulating(false)
    }
  }

  const handleReport = async () => {
    if (!selectedCase) return
    try {
      const response = await generateReport(selectedCase.id, 'markdown')
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `case-${selectedCase.id}-report.md`
      a.click()
      showToast('Report downloaded successfully')
    } catch (error: any) {
      showToast(`Report generation failed: ${error.message}`, 'error')
    }
  }

  const handleExport = async () => {
    if (!selectedCase) return
    try {
      const response = await exportData(selectedCase.id, 'json', 'all')
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `case-${selectedCase.id}.json`
      a.click()
      showToast('Data exported successfully')
    } catch (error: any) {
      showToast(`Export failed: ${error.message}`, 'error')
    }
  }

  const handleClearCases = () => {
    setConfirmModal({
      title: 'Clear All Cases',
      message: 'Are you sure you want to delete all cases? This action cannot be undone.',
      action: async () => {
        try {
          await supabase.from('cases').delete().neq('id', '00000000-0000-0000-0000-000000000000')
          setSelectedCase(null)
          refreshData()
          showToast('All cases cleared')
        } catch (error: any) {
          showToast(`Failed to clear cases: ${error.message}`, 'error')
        }
      },
    })
  }

  const handleClearReports = () => {
    setConfirmModal({
      title: 'Clear All Reports',
      message: 'Are you sure you want to delete all report data?',
      action: async () => {
        showToast('Reports cleared')
      },
    })
  }

  const handleClearSimulations = () => {
    setConfirmModal({
      title: 'Clear All Simulations',
      message: 'Are you sure you want to delete all simulation results?',
      action: async () => {
        try {
          await supabase.from('simulations').delete().neq('id', '00000000-0000-0000-0000-000000000000')
          refreshData()
          showToast('All simulations cleared')
        } catch (error: any) {
          showToast(`Failed to clear simulations: ${error.message}`, 'error')
        }
      },
    })
  }

  return (
    <div className="app">
      <TopNav
        user={user}
        onNewCase={() => {
          setStartWithNewCase(true)
          setShowCommandPalette(true)
        }}
        onScanData={() => {}}
        onFetchAPI={() => {}}
        onImport={() => {}}
        onAnalyze={handleAnalyze}
        onSimulate={handleSimulate}
        onReport={handleReport}
        onExport={handleExport}
        hasCaseSelected={!!selectedCase}
      />

      <main className="main">
        <Sidebar
          onSelectCase={setSelectedCase}
          selectedCaseId={selectedCase?.id}
          onClearCases={handleClearCases}
          onClearReports={handleClearReports}
          onClearSimulations={handleClearSimulations}
        />
        <MainContent
          selectedCase={selectedCase}
          onRunSimulation={handleSimulate}
          onAnalyze={handleAnalyze}
          onReport={handleReport}
          simulating={simulating}
          analyzing={analyzing}
        />
      </main>

      <CommandBar
        selectedCaseId={selectedCase?.id || null}
        onNewCase={() => {
          setStartWithNewCase(true)
          setShowCommandPalette(true)
        }}
        onAnalyze={handleAnalyze}
        onSimulate={handleSimulate}
        onReport={handleReport}
        onExport={handleExport}
      />

      {showCommandPalette && (
        <CommandPalette
          onClose={() => {
            setShowCommandPalette(false)
            setStartWithNewCase(false)
          }}
          onCaseCreated={setSelectedCase}
          selectedCaseId={selectedCase?.id}
          startWithNewCase={startWithNewCase}
        />
      )}

      {toast && (
        <div className={`app-toast ${toast.type}`}>
          {toast.message}
        </div>
      )}

      {confirmModal && (
        <ConfirmModal
          title={confirmModal.title}
          message={confirmModal.message}
          confirmText="Confirm"
          onConfirm={confirmModal.action}
          onCancel={() => setConfirmModal(null)}
          dangerous
        />
      )}
    </div>
  )
}

export default App
