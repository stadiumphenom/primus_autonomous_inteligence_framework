import { useState } from 'react'
import { scanData, fetchAPI, ingestFile } from '../services/api'
import '../styles/CommandBar.css'

interface CommandBarProps {
  selectedCaseId: string | null
  onNewCase: () => void
  onAnalyze: () => void
  onSimulate: () => void
  onReport: () => void
  onExport: () => void
}

export default function CommandBar({
  selectedCaseId,
  onNewCase,
  onAnalyze,
  onSimulate,
  onReport,
  onExport,
}: CommandBarProps) {
  const [showScanModal, setShowScanModal] = useState(false)
  const [showFetchModal, setShowFetchModal] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)
  const [executing, setExecuting] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const showMessage = (msg: string) => {
    setMessage(msg)
    setTimeout(() => setMessage(null), 3000)
  }

  const handleScanData = async (source: string, type: 'rss' | 'api' | 'url') => {
    if (!selectedCaseId) return

    setExecuting('scan')
    try {
      await scanData(selectedCaseId, source, type)
      showMessage('Data scan completed successfully')
      setShowScanModal(false)
    } catch (error: any) {
      showMessage(`Scan failed: ${error.message}`)
    } finally {
      setExecuting(null)
    }
  }

  const handleFetchAPI = async (endpoint: string) => {
    if (!selectedCaseId) return

    setExecuting('fetch')
    try {
      await fetchAPI(selectedCaseId, endpoint)
      showMessage('API data fetched successfully')
      setShowFetchModal(false)
    } catch (error: any) {
      showMessage(`Fetch failed: ${error.message}`)
    } finally {
      setExecuting(null)
    }
  }

  const handleImportFile = async (file: File) => {
    if (!selectedCaseId) return

    setExecuting('import')
    try {
      const content = await file.text()
      const fileType = file.name.endsWith('.json') ? 'json' : 'csv'
      await ingestFile(selectedCaseId, file.name, content, fileType)
      showMessage('File imported successfully')
      setShowImportModal(false)
    } catch (error: any) {
      showMessage(`Import failed: ${error.message}`)
    } finally {
      setExecuting(null)
    }
  }

  return (
    <>
      <div className="command-bar">
        <button
          className="cmd-bar-btn new-case"
          onClick={onNewCase}
          title="Create a new investigation case"
        >
          <span className="icon">+</span>
          New Case
        </button>

        <button
          className="cmd-bar-btn scan"
          onClick={() => setShowScanModal(true)}
          disabled={!selectedCaseId}
          title="Autonomously search and ingest relevant public data"
        >
          <span className="icon">📡</span>
          Get Data
        </button>

        <button
          className="cmd-bar-btn fetch"
          onClick={() => setShowFetchModal(true)}
          disabled={!selectedCaseId}
          title="Discover and connect to relevant public APIs"
        >
          <span className="icon">🔗</span>
          Seek API
        </button>

        <button
          className="cmd-bar-btn import"
          onClick={() => setShowImportModal(true)}
          disabled={!selectedCaseId}
          title="Import CSV or JSON dataset"
        >
          <span className="icon">📁</span>
          Import File
        </button>

        <button
          className="cmd-bar-btn analyze"
          onClick={onAnalyze}
          disabled={!selectedCaseId}
          title="Run pattern correlation analysis"
        >
          <span className="icon">📊</span>
          Analyze
        </button>

        <button
          className="cmd-bar-btn simulate"
          onClick={onSimulate}
          disabled={!selectedCaseId}
          title="Run ROSE simulation (10,000 iterations)"
        >
          <span className="icon">▶</span>
          Simulate
        </button>

        <button
          className="cmd-bar-btn report"
          onClick={onReport}
          disabled={!selectedCaseId}
          title="Generate markdown report"
        >
          <span className="icon">📄</span>
          Report
        </button>

        <button
          className="cmd-bar-btn export"
          onClick={onExport}
          disabled={!selectedCaseId}
          title="Export data to CSV or JSON"
        >
          <span className="icon">💾</span>
          Export
        </button>
      </div>

      {message && (
        <div className="command-toast">
          {message}
        </div>
      )}

      {showScanModal && (
        <GetDataModal
          onClose={() => setShowScanModal(false)}
          onSubmit={handleScanData}
          executing={executing === 'scan'}
        />
      )}

      {showFetchModal && (
        <SeekAPIModal
          onClose={() => setShowFetchModal(false)}
          onSubmit={handleFetchAPI}
          executing={executing === 'fetch'}
        />
      )}

      {showImportModal && (
        <ImportFileModal
          onClose={() => setShowImportModal(false)}
          onSubmit={handleImportFile}
          executing={executing === 'import'}
        />
      )}
    </>
  )
}

function GetDataModal({
  onClose,
  onSubmit,
  executing,
}: {
  onClose: () => void
  onSubmit: (source: string, type: 'rss' | 'api' | 'url') => void
  executing: boolean
}) {
  const [source, setSource] = useState('')
  const [type, setType] = useState<'rss' | 'api' | 'url'>('url')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (source.trim()) {
      onSubmit(source.trim(), type)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2>Get Data</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Source Type:</label>
            <select value={type} onChange={(e) => setType(e.target.value as any)}>
              <option value="url">Web Page</option>
              <option value="rss">RSS Feed</option>
              <option value="api">API Endpoint</option>
            </select>
          </div>
          <div className="form-group">
            <label>URL:</label>
            <input
              type="url"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="https://example.com"
              required
              autoFocus
            />
          </div>
          <div className="modal-actions">
            <button type="button" onClick={onClose} disabled={executing}>
              Cancel
            </button>
            <button type="submit" disabled={executing}>
              {executing ? 'Getting Data...' : 'Get Data'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function SeekAPIModal({
  onClose,
  onSubmit,
  executing,
}: {
  onClose: () => void
  onSubmit: (endpoint: string) => void
  executing: boolean
}) {
  const [endpoint, setEndpoint] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (endpoint.trim()) {
      onSubmit(endpoint.trim())
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2>Seek API</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>API Endpoint:</label>
            <input
              type="url"
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              placeholder="https://api.example.com/data"
              required
              autoFocus
            />
          </div>
          <div className="modal-actions">
            <button type="button" onClick={onClose} disabled={executing}>
              Cancel
            </button>
            <button type="submit" disabled={executing}>
              {executing ? 'Seeking...' : 'Seek API'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ImportFileModal({
  onClose,
  onSubmit,
  executing,
}: {
  onClose: () => void
  onSubmit: (file: File) => void
  executing: boolean
}) {
  const [file, setFile] = useState<File | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (file) {
      onSubmit(file)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2>Import File</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Select File (CSV or JSON):</label>
            <input
              type="file"
              accept=".csv,.json"
              onChange={handleFileChange}
              required
            />
            {file && (
              <p className="file-info">
                Selected: {file.name} ({Math.round(file.size / 1024)}KB)
              </p>
            )}
          </div>
          <div className="modal-actions">
            <button type="button" onClick={onClose} disabled={executing}>
              Cancel
            </button>
            <button type="submit" disabled={executing || !file}>
              {executing ? 'Importing...' : 'Import'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
