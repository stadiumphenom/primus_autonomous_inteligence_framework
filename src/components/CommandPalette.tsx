import { useState } from 'react'
import { supabase, Case } from '../supabase'
import { analyzeCase, generateReport, exportData } from '../services/api'
import { runSimulation } from '../services/simulation'
import '../styles/CommandPalette.css'

interface CommandPaletteProps {
  onClose: () => void
  onCaseCreated: (caseData: Case) => void
  selectedCaseId?: string | null
  startWithNewCase?: boolean
}

export default function CommandPalette({ onClose, onCaseCreated, selectedCaseId, startWithNewCase = false }: CommandPaletteProps) {
  const [command, setCommand] = useState('')
  const [isCreating, setIsCreating] = useState(startWithNewCase)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [executing, setExecuting] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const showMessage = (msg: string) => {
    setMessage(msg)
    setTimeout(() => {
      setMessage(null)
      onClose()
    }, 2000)
  }

  const handleCommand = async () => {
    const cmd = command.toLowerCase().trim()

    if (cmd === '/new_case' || cmd === '') {
      setIsCreating(true)
      return
    }

    if (!selectedCaseId) {
      showMessage('Please select a case first')
      return
    }

    setExecuting(true)

    try {
      if (cmd === '/scan_data') {
        showMessage('Use the "Scan Data" button in the command bar')
      } else if (cmd === '/fetch_api') {
        showMessage('Use the "Fetch API" button in the command bar')
      } else if (cmd === '/ingest_file') {
        showMessage('Use the "Import File" button in the command bar')
      } else if (cmd === '/analyze') {
        await analyzeCase(selectedCaseId)
        showMessage('Analysis completed successfully')
      } else if (cmd === '/simulate') {
        await runSimulation(selectedCaseId)
        showMessage('ROSE simulation completed successfully')
      } else if (cmd === '/report') {
        const response = await generateReport(selectedCaseId, 'markdown')
        const blob = await response.blob()
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `case-${selectedCaseId}-report.md`
        a.click()
        showMessage('Report downloaded successfully')
      } else if (cmd === '/export') {
        const response = await exportData(selectedCaseId, 'json', 'all')
        const blob = await response.blob()
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `case-${selectedCaseId}.json`
        a.click()
        showMessage('Data exported successfully')
      } else {
        showMessage('Unknown command')
      }
    } catch (error: any) {
      showMessage(`Error: ${error.message}`)
    } finally {
      setExecuting(false)
    }
  }

  const createCase = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const { data: session } = await supabase.auth.getSession()
      if (!session.session?.user) {
        showMessage('Authentication error: Please sign in again')
        return
      }

      const { data, error } = await supabase
        .from('cases')
        .insert({
          title,
          description,
          user_id: session.session.user.id,
          status: 'active',
        })
        .select()
        .single()

      if (error) {
        console.error('Case creation error:', error)
        showMessage(`Error creating case: ${error.message}`)
        return
      }

      if (data) {
        onCaseCreated(data)
        onClose()
      }
    } catch (error: any) {
      console.error('Unexpected error:', error)
      showMessage(`Failed to create case: ${error.message}`)
    }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="command-palette" onClick={(e) => e.stopPropagation()}>
        {!isCreating ? (
          <>
            <input
              type="text"
              placeholder="Enter command (e.g., /new_case, /analyze, /simulate)"
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !executing && handleCommand()}
              autoFocus
              disabled={executing}
            />
            {message && (
              <div className="command-message">
                {message}
              </div>
            )}
            <div className="commands-help">
              <h3>Available Commands:</h3>
              <ul>
                <li><code>/new_case</code> - Create new case</li>
                <li><code>/scan_data</code> - Scan open data sources (use button)</li>
                <li><code>/fetch_api</code> - Call public API endpoint (use button)</li>
                <li><code>/ingest_file</code> - Upload CSV or JSON dataset (use button)</li>
                <li><code>/analyze</code> - Run pattern correlation analysis</li>
                <li><code>/simulate</code> - Run ROSE simulation (10,000 iterations)</li>
                <li><code>/report</code> - Generate markdown report</li>
                <li><code>/export</code> - Export data to CSV or JSON</li>
              </ul>
              <p className="help-note">Commands require an active case selection</p>
            </div>
          </>
        ) : (
          <form onSubmit={createCase} className="case-form">
            <h2>Create New Case</h2>
            <input
              type="text"
              placeholder="Case Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              autoFocus
            />
            <textarea
              placeholder="Case Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
            />
            <div className="form-actions">
              <button type="button" onClick={onClose}>Cancel</button>
              <button type="submit">Create Case</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
