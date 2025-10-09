import { useState, useEffect } from 'react'
import { supabase, Case, Note, Resource, Simulation } from '../supabase'
import { runSimulation } from '../services/simulation'
import { analyzeCase, generateReport, exportData } from '../services/api'
import ResourcesTab from './ResourcesTab'
import '../styles/CaseDetail.css'

interface CaseDetailProps {
  caseData: Case
}

export default function CaseDetail({ caseData }: CaseDetailProps) {
  const [notes, setNotes] = useState<Note[]>([])
  const [resources, setResources] = useState<Resource[]>([])
  const [simulations, setSimulations] = useState<Simulation[]>([])
  const [activeTab, setActiveTab] = useState<'notes' | 'resources' | 'simulations' | 'analysis'>('notes')
  const [simulating, setSimulating] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState<any>(null)
  const [showActions, setShowActions] = useState(false)

  useEffect(() => {
    loadNotes()
    loadResources()
    loadSimulations()
  }, [caseData.id])

  const loadNotes = async () => {
    const { data } = await supabase
      .from('notes')
      .select('*')
      .eq('case_id', caseData.id)
      .order('created_at', { ascending: false })
    if (data) setNotes(data)
  }

  const loadResources = async () => {
    const { data } = await supabase
      .from('resources')
      .select('*')
      .eq('case_id', caseData.id)
      .order('created_at', { ascending: false })
    if (data) setResources(data)
  }

  const loadSimulations = async () => {
    const { data } = await supabase
      .from('simulations')
      .select('*')
      .eq('case_id', caseData.id)
      .order('created_at', { ascending: false })
    if (data) setSimulations(data)
  }

  const handleRunSimulation = async () => {
    setSimulating(true)
    try {
      await runSimulation(caseData.id)
      await loadSimulations()
      setActiveTab('simulations')
    } catch (error) {
      console.error('Simulation error:', error)
      alert('Simulation failed. Please try again.')
    } finally {
      setSimulating(false)
    }
  }

  const handleAnalyze = async () => {
    setAnalyzing(true)
    try {
      const result = await analyzeCase(caseData.id)
      setAnalysis(result.analysis)
      await loadNotes()
      setActiveTab('analysis')
    } catch (error) {
      console.error('Analysis error:', error)
      alert('Analysis failed. Please try again.')
    } finally {
      setAnalyzing(false)
    }
  }

  const handleReport = async () => {
    try {
      const response = await generateReport(caseData.id, 'markdown')
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `case-${caseData.id}-report.md`
      a.click()
    } catch (error) {
      console.error('Report error:', error)
      alert('Report generation failed.')
    }
  }

  const handleExport = async (format: 'csv' | 'json') => {
    try {
      const response = await exportData(caseData.id, format, 'all')
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `case-${caseData.id}.${format}`
      a.click()
    } catch (error) {
      console.error('Export error:', error)
      alert('Export failed.')
    }
  }

  return (
    <div className="case-detail">
      <header className="case-header">
        <h1>{caseData.title}</h1>
        <span className={`badge ${caseData.status}`}>{caseData.status}</span>
        <div className="action-buttons">
          <button onClick={handleAnalyze} disabled={analyzing} className="analyze-btn">
            {analyzing ? 'Analyzing...' : 'Analyze'}
          </button>
          <button onClick={handleRunSimulation} disabled={simulating} className="sim-btn">
            {simulating ? 'Running ROSE...' : 'Simulate'}
          </button>
          <button onClick={handleReport} className="report-btn">Report</button>
          <button onClick={() => setShowActions(!showActions)} className="more-btn">•••</button>
        </div>
        {showActions && (
          <div className="actions-menu">
            <button onClick={() => handleExport('json')}>Export JSON</button>
            <button onClick={() => handleExport('csv')}>Export CSV</button>
          </div>
        )}
      </header>

      <p className="case-description">{caseData.description}</p>

      <nav className="tabs">
        <button
          className={activeTab === 'notes' ? 'active' : ''}
          onClick={() => setActiveTab('notes')}
        >
          Notes ({notes.length})
        </button>
        <button
          className={activeTab === 'resources' ? 'active' : ''}
          onClick={() => setActiveTab('resources')}
        >
          Resources ({resources.length})
        </button>
        <button
          className={activeTab === 'analysis' ? 'active' : ''}
          onClick={() => setActiveTab('analysis')}
        >
          Analysis
        </button>
        <button
          className={activeTab === 'simulations' ? 'active' : ''}
          onClick={() => setActiveTab('simulations')}
        >
          Simulations ({simulations.length})
        </button>
      </nav>

      <div className="tab-content">
        {activeTab === 'notes' && (
          <div className="notes-list">
            {notes.length === 0 ? (
              <p className="empty">No notes yet</p>
            ) : (
              notes.map((note) => (
                <div key={note.id} className="note-card">
                  <div className="note-header">
                    <span className={`type ${note.type}`}>{note.type}</span>
                    <span className="date">{new Date(note.created_at).toLocaleString()}</span>
                  </div>
                  <p>{note.content}</p>
                  {note.tags.length > 0 && (
                    <div className="tags">
                      {note.tags.map((tag, i) => (
                        <span key={i} className="tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'resources' && (
          <ResourcesTab
            caseId={caseData.id}
            resources={resources}
            onRefresh={loadResources}
          />
        )}

        {activeTab === 'analysis' && (
          <div className="analysis-view">
            {!analysis ? (
              <p className="empty">No analysis yet. Click Analyze button to run pattern correlation.</p>
            ) : (
              <div className="analysis-card">
                <h3>Case Analysis</h3>
                <div className="stats-grid">
                  <div className="stat">
                    <span className="label">Total Data Points</span>
                    <span className="value">{analysis.summary.total_notes + analysis.summary.total_resources}</span>
                  </div>
                  <div className="stat">
                    <span className="label">Data Quality</span>
                    <span className="value">{analysis.quality.level.toUpperCase()}</span>
                  </div>
                  <div className="stat">
                    <span className="label">Quality Score</span>
                    <span className="value">{analysis.quality.score}/100</span>
                  </div>
                  <div className="stat">
                    <span className="label">Activity Trend</span>
                    <span className="value">{analysis.temporal.activity_trend}</span>
                  </div>
                </div>

                {analysis.tags && analysis.tags.length > 0 && (
                  <div className="section">
                    <h4>Top Tags</h4>
                    <div className="tags">
                      {analysis.tags.map((t: any, i: number) => (
                        <span key={i} className="tag">
                          {t.tag} ({t.count})
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.correlations && analysis.correlations.length > 0 && (
                  <div className="section">
                    <h4>Correlations</h4>
                    <ul>
                      {analysis.correlations.map((c: string, i: number) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {analysis.recommendations && analysis.recommendations.length > 0 && (
                  <div className="section">
                    <h4>Recommendations</h4>
                    <ul>
                      {analysis.recommendations.map((r: string, i: number) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'simulations' && (
          <div className="simulations-list">
            {simulations.length === 0 ? (
              <p className="empty">No simulations yet</p>
            ) : (
              simulations.map((sim) => (
                <div key={sim.id} className="simulation-card">
                  <div className="sim-header">
                    <h3>ROSE Simulation</h3>
                    <span className="meta">
                      {sim.run_count.toLocaleString()} iterations · {sim.duration_ms}ms
                    </span>
                  </div>
                  <div className="outcomes">
                    {sim.outcomes.map((outcome: any, i: number) => (
                      <div key={i} className="outcome">
                        <div className="outcome-header">
                          <span className="rank">#{outcome.rank}</span>
                          <span className="confidence">{outcome.confidence}% confidence</span>
                        </div>
                        <h4>{outcome.scenario}</h4>

                        {outcome.what_happened && (
                          <div className="conclusion-section">
                            <strong>What Happened:</strong>
                            <p>{outcome.what_happened}</p>
                          </div>
                        )}

                        {outcome.who_involved && (
                          <div className="conclusion-section">
                            <strong>Who Is Involved:</strong>
                            <p>{outcome.who_involved}</p>
                          </div>
                        )}

                        {outcome.where_when && (
                          <div className="conclusion-section">
                            <strong>Where & When:</strong>
                            <p>{outcome.where_when}</p>
                          </div>
                        )}

                        {outcome.probable_outcome && (
                          <div className="conclusion-section">
                            <strong>Probable Outcome:</strong>
                            <p>{outcome.probable_outcome}</p>
                          </div>
                        )}

                        {outcome.contradictions && outcome.contradictions.length > 0 && (
                          <div className="conclusion-section">
                            <strong>Contradictions:</strong>
                            <ul>
                              {outcome.contradictions.map((c: string, idx: number) => (
                                <li key={idx}>{c}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {outcome.anomalies && outcome.anomalies.length > 0 && (
                          <div className="conclusion-section">
                            <strong>Anomalies:</strong>
                            <ul>
                              {outcome.anomalies.map((a: string, idx: number) => (
                                <li key={idx}>{a}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="conclusion-section reasoning">
                          <strong>Analysis:</strong>
                          <p>{outcome.reasoning}</p>
                        </div>

                        {outcome.key_sources && (
                          <div className="conclusion-section sources">
                            <strong>Data Sources:</strong>
                            <p>{outcome.key_sources}</p>
                          </div>
                        )}

                        {outcome.contributing_patterns && outcome.contributing_patterns.length > 0 && (
                          <div className="conclusion-section patterns">
                            <strong>Key Patterns:</strong>
                            <div className="pattern-tags">
                              {outcome.contributing_patterns.map((p: string, idx: number) => (
                                <span key={idx} className="pattern-tag">{p}</span>
                              ))}
                            </div>
                          </div>
                        )}

                        {outcome.reflection && (
                          <div className="reflection-badge">
                            <span className="reflection-icon">🔍</span>
                            <span className="reflection-text">{outcome.reflection}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <span className="date">{new Date(sim.created_at).toLocaleString()}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}
