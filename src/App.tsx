import { useState, useEffect } from 'react'
import { supabase, Case } from './supabase'
import CaseList from './components/CaseList'
import CaseDetail from './components/CaseDetail'
import CommandPalette from './components/CommandPalette'
import CommandBar from './components/CommandBar'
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
  const [refreshKey, setRefreshKey] = useState(0)
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null)

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({message, type})
    setTimeout(() => setToast(null), 3000)
  }

  const refreshData = () => {
    setRefreshKey(prev => prev + 1)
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

  return (
    <div className="app">
      <header className="header">
        <h1>PRIMUS</h1>
        <p className="tagline">Autonomous Intelligence Framework</p>
        <button onClick={() => {
          setStartWithNewCase(false)
          setShowCommandPalette(true)
        }} className="cmd-btn">
          Commands (⌘K)
        </button>
        <span className="user-info" title={`User ID: ${user.id}`}>
          {user.email}
        </span>
        <button onClick={() => supabase.auth.signOut()} className="signout-btn">
          Sign Out
        </button>
      </header>

      <CommandBar
        selectedCaseId={selectedCase?.id || null}
        onNewCase={() => {
          setStartWithNewCase(true)
          setShowCommandPalette(true)
        }}
        onAnalyze={async () => {
          if (!selectedCase) return;
          try {
            await analyzeCase(selectedCase.id);
            showToast('Analysis completed successfully');
            refreshData();
          } catch (error: any) {
            showToast(`Analysis failed: ${error.message}`, 'error');
          }
        }}
        onSimulate={async () => {
          if (!selectedCase) return;
          try {
            await runSimulation(selectedCase.id);
            showToast('ROSE simulation completed successfully');
            refreshData();
          } catch (error: any) {
            showToast(`Simulation failed: ${error.message}`, 'error');
          }
        }}
        onReport={async () => {
          if (!selectedCase) return;
          try {
            const response = await generateReport(selectedCase.id, 'markdown');
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `case-${selectedCase.id}-report.md`;
            a.click();
            showToast('Report downloaded successfully');
          } catch (error: any) {
            showToast(`Report generation failed: ${error.message}`, 'error');
          }
        }}
        onExport={async () => {
          if (!selectedCase) return;
          try {
            const response = await exportData(selectedCase.id, 'json', 'all');
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `case-${selectedCase.id}.json`;
            a.click();
            showToast('Data exported successfully');
          } catch (error: any) {
            showToast(`Export failed: ${error.message}`, 'error');
          }
        }}
      />

      <main className="main">
        <aside className="sidebar">
          <CaseList onSelectCase={setSelectedCase} selectedCaseId={selectedCase?.id} key={`cases-${refreshKey}`} />
        </aside>
        <section className="content">
          {selectedCase ? (
            <CaseDetail caseData={selectedCase} key={`detail-${selectedCase.id}-${refreshKey}`} />
          ) : (
            <div className="empty-state">
              <h2>No Case Selected</h2>
              <p>Select a case from the sidebar or create a new one with ⌘K</p>
            </div>
          )}
        </section>
      </main>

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
    </div>
  )
}

export default App
