import { useState, useEffect } from 'react'
import { supabase, Case } from '../supabase'
import '../styles/Sidebar.css'

interface SidebarProps {
  onSelectCase: (caseData: Case) => void
  selectedCaseId?: string
  onClearCases: () => void
  onClearReports: () => void
  onClearSimulations: () => void
  onAnalyze: () => void
  onSimulate: () => void
  onOpenCommandPalette: () => void
}

export default function Sidebar({
  onSelectCase,
  selectedCaseId,
  onClearCases,
  onClearReports,
  onClearSimulations,
  onAnalyze,
  onSimulate,
  onOpenCommandPalette,
}: SidebarProps) {
  const [cases, setCases] = useState<Case[]>([])
  const [loading, setLoading] = useState(true)
  const [collapsed, setCollapsed] = useState(false)
  const [expandedSections, setExpandedSections] = useState({
    cases: true,
    operations: false,
    tools: false,
    settings: false,
  })

  useEffect(() => {
    loadCases()
  }, [])

  const loadCases = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('cases')
      .select('*')
      .order('created_at', { ascending: false })

    if (!error && data) {
      setCases(data)
    }
    setLoading(false)
  }

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }))
  }

  const activeCases = cases.filter((c) => c.status === 'active')
  const archivedCases = cases.filter((c) => c.status === 'archived')

  if (collapsed) {
    return (
      <div className="sidebar collapsed">
        <button className="collapse-btn" onClick={() => setCollapsed(false)} title="Expand sidebar">
          ▶
        </button>
      </div>
    )
  }

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <button className="collapse-btn" onClick={() => setCollapsed(true)} title="Collapse sidebar">
          ◀
        </button>
      </div>

      <div className="sidebar-content">
        <div className="sidebar-section">
          <button
            className="section-header"
            onClick={() => toggleSection('cases')}
          >
            <span className="section-title">CASES</span>
            <span className="section-icon">{expandedSections.cases ? '▼' : '▶'}</span>
          </button>
          {expandedSections.cases && (
            <div className="section-content">
              {loading ? (
                <div className="section-loading">Loading...</div>
              ) : (
                <>
                  {activeCases.length > 0 && (
                    <div className="case-group">
                      <div className="case-group-label">Active</div>
                      {activeCases.map((c) => (
                        <div
                          key={c.id}
                          className={`case-item ${selectedCaseId === c.id ? 'selected' : ''}`}
                          onClick={() => onSelectCase(c)}
                        >
                          <div className="case-title">{c.title}</div>
                          <div className="case-status">{c.status}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {archivedCases.length > 0 && (
                    <div className="case-group">
                      <div className="case-group-label">Archived</div>
                      {archivedCases.map((c) => (
                        <div
                          key={c.id}
                          className={`case-item ${selectedCaseId === c.id ? 'selected' : ''}`}
                          onClick={() => onSelectCase(c)}
                        >
                          <div className="case-title">{c.title}</div>
                          <div className="case-status">{c.status}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {cases.length === 0 && (
                    <div className="section-empty">No cases yet</div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <div className="sidebar-section">
          <button
            className="section-header"
            onClick={() => toggleSection('operations')}
          >
            <span className="section-title">OPERATIONS</span>
            <span className="section-icon">{expandedSections.operations ? '▼' : '▶'}</span>
          </button>
          {expandedSections.operations && (
            <div className="section-content">
              <button className="section-item" disabled={!selectedCaseId} onClick={onOpenCommandPalette}>
                Resources
              </button>
              <button className="section-item" disabled={!selectedCaseId} onClick={onOpenCommandPalette}>
                Notes
              </button>
              <button className="section-item" disabled={!selectedCaseId} onClick={onOpenCommandPalette}>
                Simulations
              </button>
            </div>
          )}
        </div>

        <div className="sidebar-section">
          <button
            className="section-header"
            onClick={() => toggleSection('tools')}
          >
            <span className="section-title">TOOLS</span>
            <span className="section-icon">{expandedSections.tools ? '▼' : '▶'}</span>
          </button>
          {expandedSections.tools && (
            <div className="section-content">
              <button className="section-item" disabled={!selectedCaseId} onClick={onOpenCommandPalette}>
                Scan Data
              </button>
              <button className="section-item" disabled={!selectedCaseId} onClick={onAnalyze}>
                Analyze
              </button>
              <button className="section-item" disabled={!selectedCaseId} onClick={onSimulate}>
                Simulate
              </button>
            </div>
          )}
        </div>

        <div className="sidebar-section">
          <button
            className="section-header"
            onClick={() => toggleSection('settings')}
          >
            <span className="section-title">SETTINGS</span>
            <span className="section-icon">{expandedSections.settings ? '▼' : '▶'}</span>
          </button>
          {expandedSections.settings && (
            <div className="section-content">
              <button className="section-item danger" onClick={onClearCases}>
                Clear All Cases
              </button>
              <button className="section-item danger" onClick={onClearReports}>
                Clear Reports
              </button>
              <button className="section-item danger" onClick={onClearSimulations}>
                Clear Simulations
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
