import { useState, useEffect } from 'react'
import { supabase } from '../supabase'
import '../styles/TopNav.css'

interface TopNavProps {
  user: any
  onNewCase: () => void
}

export default function TopNav({
  user,
  onNewCase,
}: TopNavProps) {
  const [connectionStatus, setConnectionStatus] = useState<'online' | 'checking' | 'offline'>('checking')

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
      </div>
    </div>
  )
}
