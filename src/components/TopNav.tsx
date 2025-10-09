import { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import '../styles/TopNav.css'

interface TopNavProps {
  user: any
  onNewCase: () => void
  onScanData: () => void
  onFetchAPI: () => void
  onImport: () => void
  onAnalyze: () => void
  onSimulate: () => void
  onReport: () => void
  onExport: () => void
  hasCaseSelected: boolean
}

export default function TopNav({
  user,
  onNewCase,
  onScanData,
  onFetchAPI,
  onImport,
  onAnalyze,
  onSimulate,
  onReport,
  onExport,
  hasCaseSelected,
}: TopNavProps) {
  const [connectionStatus, setConnectionStatus] = useState<'online' | 'checking' | 'offline'>('checking')
  const [showExportMenu, setShowExportMenu] = useState(false)

  useEffect(() => {
    checkConnection()
    const interval = setInterval(checkConnection, 30000)
    return () => clearInterval(interval)
  }, [])

  const checkConnection = async () => {
    try {
      const { error } = await supabase.from('cases').select('id').limit(1)
      setConnectionStatus(error ? 'offline' : 'online')
    } catch {
      setConnectionStatus('offline')
    }
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
  }

  const statusIcon = connectionStatus === 'online' ? '🟢' : connectionStatus === 'offline' ? '🔴' : '🟡'
  const statusText = connectionStatus === 'online' ? 'Online' : connectionStatus === 'offline' ? 'Offline' : 'Checking'

  return (
    <div className="top-nav">
      <div className="nav-header">
        <div className="brand">
          <h1>PRIMUS</h1>
          <span className="divider">|</span>
          <span className="subtitle">Intelligence Console</span>
        </div>

        <div className="nav-actions">
          <div className="status-indicator">
            <span className="status-icon">{statusIcon}</span>
            <span className="status-text">Status: {statusText}</span>
          </div>
          <button className="settings-btn" title="Settings">⚙️</button>
          <button className="logout-btn" onClick={handleSignOut} title={user?.email}>
            🔒 Logout
          </button>
        </div>
      </div>

      <div className="nav-toolbar">
        <button className="toolbar-btn primary" onClick={onNewCase}>
          + New Case
        </button>
        <button
          className="toolbar-btn"
          onClick={onScanData}
          disabled={!hasCaseSelected}
          title="Scan Data"
        >
          Scan Data
        </button>
        <button
          className="toolbar-btn"
          onClick={onFetchAPI}
          disabled={!hasCaseSelected}
          title="Fetch API"
        >
          Fetch API
        </button>
        <button
          className="toolbar-btn"
          onClick={onImport}
          disabled={!hasCaseSelected}
          title="Import File"
        >
          Import
        </button>
        <button
          className="toolbar-btn"
          onClick={onAnalyze}
          disabled={!hasCaseSelected}
          title="Analyze Case"
        >
          Analyze
        </button>
        <button
          className="toolbar-btn"
          onClick={onSimulate}
          disabled={!hasCaseSelected}
          title="Run Simulation"
        >
          Simulate
        </button>
        <button
          className="toolbar-btn"
          onClick={onReport}
          disabled={!hasCaseSelected}
          title="Generate Report"
        >
          Report
        </button>
        <div className="export-wrapper">
          <button
            className="toolbar-btn"
            onClick={() => setShowExportMenu(!showExportMenu)}
            disabled={!hasCaseSelected}
            title="Export Data"
          >
            Export ▾
          </button>
          {showExportMenu && hasCaseSelected && (
            <div className="export-menu">
              <button onClick={() => { onExport(); setShowExportMenu(false); }}>
                Export JSON
              </button>
              <button onClick={() => { onExport(); setShowExportMenu(false); }}>
                Export CSV
              </button>
              <button onClick={() => { onExport(); setShowExportMenu(false); }}>
                Export Markdown
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
