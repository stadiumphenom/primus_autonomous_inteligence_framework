import { useState, useEffect } from 'react'
import { supabase, Case, Note, Resource, Simulation } from '../supabase'
import ResourcesTab from './ResourcesTab'
import CommandBar from './CommandBar'
import '../styles/MainContent.css'

interface MainContentProps {
  selectedCase: Case | null
  onRunSimulation: () => void
  onAnalyze: () => void
  onReport: () => void
  simulating: boolean
  analyzing: boolean
}

export default function MainContent({
  selectedCase,
  onRunSimulation,
  onAnalyze,
  onReport,
  simulating,
  analyzing,
}: MainContentProps) {
  const [notes, setNotes] = useState<Note[]>([])
  const [resources, setResources] = useState<Resource[]>([])
  const [simulations, setSimulations] = useState<Simulation[]>([])
  const [activeTab, setActiveTab] = useState<'overview' | 'notes' | 'resources' | 'analysis' | 'simulations'>('overview')
  const [analysis] = useState<any>(null)

  useEffect(() => {
    if (selectedCase) {
      loadData()
      setActiveTab('overview')
    }
  }, [selectedCase?.id])

  const loadData = async () => {
    if (!selectedCase) return

    const [notesRes, resourcesRes, simulationsRes] = await Promise.all([
      supabase.from('notes').select('*').eq('case_id', selectedCase.id).order('created_at', { ascending: false }),
      supabase.from('resources').select('*').eq('case_id', selectedCase.id).order('created_at', { ascending: false }),
      supabase.from('simulations').select('*').eq('case_id', selectedCase.id).order('created_at', { ascending: false }),
    ])

    if (notesRes.data) setNotes(notesRes.data)
    if (resourcesRes.data) setResources(resourcesRes.data)
    if (simulationsRes.data) setSimulations(simulationsRes.data)
  }

  if (!selectedCase) {
    return (
      <div className="main-content empty">
        <div className="empty-state">
          <div className="empty-icon">📊</div>
          <h2>No Case Selected</h2>
          <p>Select an existing case from the sidebar or create a new one to begin your investigation.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="main-content">
      <div className="content-header">
        <div className="header-info">
          <h1>{selectedCase.title}</h1>
          <span className={`status-badge ${selectedCase.status}`}>{selectedCase.status}</span>
        </div>
        <div className="header-actions">
          <button onClick={onAnalyze} disabled={analyzing} className="action-btn">
            {analyzing ? 'Analyzing...' : 'Analyze'}
          </button>
          <button onClick={onRunSimulation} disabled={simulating} className="action-btn">
            {simulating ? 'Running...' : 'Simulate'}
          </button>
          <button onClick={onReport} className="action-btn">
            Report
          </button>
        </div>
      </div>

      <div className="content-tabs">
        <button
          className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`tab ${activeTab === 'notes' ? 'active' : ''}`}
          onClick={() => setActiveTab('notes')}
        >
          Notes ({notes.length})
        </button>
        <button
          className={`tab ${activeTab === 'resources' ? 'active' : ''}`}
          onClick={() => setActiveTab('resources')}
        >
          Resources ({resources.length})
        </button>
        <button
          className={`tab ${activeTab === 'analysis' ? 'active' : ''}`}
          onClick={() => setActiveTab('analysis')}
        >
          Analysis
        </button>
        <button
          className={`tab ${activeTab === 'simulations' ? 'active' : ''}`}
          onClick={() => setActiveTab('simulations')}
        >
          Simulations ({simulations.length})
        </button>
      </div>

      <CommandBar
        selectedCaseId={selectedCase.id}
        onNewCase={() => {}}
        onAnalyze={onAnalyze}
        onSimulate={onRunSimulation}
        onReport={onReport}
        onExport={() => {}}
      />

      <div className="content-body">
        {activeTab === 'overview' && (
          <div className="overview-view">
            <div className="overview-section">
              <h2>Case Description</h2>
              <p>{selectedCase.description || 'No description provided.'}</p>
            </div>
            <div className="overview-stats">
              <div className="stat-card">
                <div className="stat-label">Total Notes</div>
                <div className="stat-value">{notes.length}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Total Resources</div>
                <div className="stat-value">{resources.length}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Simulations Run</div>
                <div className="stat-value">{simulations.length}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Case Status</div>
                <div className="stat-value">{selectedCase.status}</div>
              </div>
            </div>
            <div className="overview-section">
              <h2>Quick Actions</h2>
              <div className="quick-actions">
                <button onClick={onAnalyze} disabled={analyzing} className="quick-action-btn">
                  Run Analysis
                </button>
                <button onClick={onRunSimulation} disabled={simulating} className="quick-action-btn">
                  Run Simulation
                </button>
                <button onClick={onReport} className="quick-action-btn">
                  Generate Report
                </button>
              </div>
            </div>

            {simulations.length > 0 && (
              <div className="overview-section">
                <h2>Latest Simulation Results - ROSE v5.0</h2>
                <div className="simulation-card">
                  <div className="sim-header">
                    <h3>ROSE Two-Phase Recursive Analysis</h3>
                    <span className="sim-meta">
                      {simulations[0].run_count.toLocaleString()} Monte Carlo runs · {simulations[0].duration_ms}ms
                    </span>
                  </div>
                  <div className="sim-outcomes">
                    {simulations[0].outcomes.map((outcome: any, i: number) => (
                      <div key={i} className="outcome">
                        <div className="outcome-header">
                          <span className="rank">#{outcome.rank}</span>
                          <span className="confidence">{outcome.confidence}%</span>
                        </div>
                        <h4>{outcome.scenario}</h4>

                        {outcome.clue_summary && (
                          <div className="clue-summary">
                            <h5>Clue Summary</h5>
                            <p className="summary-text">{outcome.clue_summary}</p>
                          </div>
                        )}

                        {outcome.clue_analysis && (
                          <div className="clue-analysis">
                            <h5>Investigation Framework</h5>
                            <div className="clue-grid">
                              <div className="clue-item">
                                <span className="clue-label">WHO:</span>
                                <span className="clue-value">{outcome.clue_analysis.who}</span>
                              </div>
                              <div className="clue-item">
                                <span className="clue-label">WHAT:</span>
                                <span className="clue-value">{outcome.clue_analysis.what}</span>
                              </div>
                              <div className="clue-item">
                                <span className="clue-label">WHERE:</span>
                                <span className="clue-value">{outcome.clue_analysis.where}</span>
                              </div>
                              <div className="clue-item">
                                <span className="clue-label">WHEN:</span>
                                <span className="clue-value">{outcome.clue_analysis.when}</span>
                              </div>
                              <div className="clue-item">
                                <span className="clue-label">WHY:</span>
                                <span className="clue-value">{outcome.clue_analysis.why}</span>
                              </div>
                              <div className="clue-item">
                                <span className="clue-label">HOW:</span>
                                <span className="clue-value">{outcome.clue_analysis.how}</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {outcome.narrative && (
                          <div className="narrative-section">
                            <h5>Forensic Reconstruction</h5>
                            <p className="narrative-text">{outcome.narrative}</p>
                          </div>
                        )}

                        {outcome.visual_logic_map && (
                          <div className="visual-logic-map">
                            <h5>Visual Logic Map</h5>
                            <div className="logic-map-grid">
                              <div className="logic-item">
                                <span className="logic-label">Timeline:</span>
                                <span className="logic-value">{outcome.visual_logic_map.timeline_summary}</span>
                              </div>
                              <div className="logic-item">
                                <span className="logic-label">Location Cluster:</span>
                                <span className="logic-value">{outcome.visual_logic_map.location_cluster}</span>
                              </div>
                              <div className="logic-item">
                                <span className="logic-label">Entity Flow:</span>
                                <span className="logic-value">{outcome.visual_logic_map.entity_flow}</span>
                              </div>
                              <div className="logic-item">
                                <span className="logic-label">Anomaly:</span>
                                <span className="logic-value">{outcome.visual_logic_map.anomaly_notes}</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {outcome.supporting_evidence && (outcome.supporting_evidence.note_refs.length > 0 || outcome.supporting_evidence.resource_refs.length > 0) && (
                          <div className="supporting-evidence">
                            <h5>Supporting Evidence</h5>
                            {outcome.supporting_evidence.note_refs.length > 0 && (
                              <div className="evidence-group">
                                <ul className="evidence-list">
                                  {outcome.supporting_evidence.note_refs.map((ref: string, idx: number) => (
                                    <li key={idx}>{ref}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {outcome.supporting_evidence.resource_refs.length > 0 && (
                              <div className="evidence-group">
                                <ul className="evidence-list">
                                  {outcome.supporting_evidence.resource_refs.map((ref: string, idx: number) => (
                                    <li key={idx}>{ref}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}

                        {outcome.anomalies && outcome.anomalies.length > 0 && (
                          <div className="anomalies-section">
                            <h5>Anomalies Detected</h5>
                            <ul className="anomaly-list">
                              {outcome.anomalies.map((anomaly: string, idx: number) => (
                                <li key={idx}>{anomaly}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="technical-details">
                          <h5>Validation Metrics</h5>
                          <p>{outcome.reasoning}</p>
                          {outcome.reflection && (
                            <div className="reflection">
                              <span className="reflection-icon">🔍</span>
                              <span>{outcome.reflection}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="sim-footer">
                    {new Date(simulations[0].created_at).toLocaleString()}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="notes-view">
            {notes.length === 0 ? (
              <div className="tab-empty">No notes yet. Add notes using the Import or Scan tools.</div>
            ) : (
              notes.map((note) => (
                <div key={note.id} className="note-card">
                  <div className="note-meta">
                    <span className={`note-type ${note.type}`}>{note.type}</span>
                    <span className="note-date">{new Date(note.created_at).toLocaleString()}</span>
                  </div>
                  <p className="note-content">{note.content}</p>
                  {note.tags.length > 0 && (
                    <div className="note-tags">
                      {note.tags.map((tag, i) => (
                        <span key={i} className="tag">{tag}</span>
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
            caseId={selectedCase.id}
            resources={resources}
            onRefresh={loadData}
          />
        )}

        {activeTab === 'analysis' && (
          <div className="analysis-view">
            {!analysis ? (
              <div className="tab-empty">
                No analysis available. Click the Analyze button to generate insights.
              </div>
            ) : (
              <div className="analysis-content">
                <h2>Analysis Results</h2>
                <div className="analysis-stats">
                  <div className="stat">
                    <span className="label">Quality Score</span>
                    <span className="value">{analysis.quality?.score || 'N/A'}</span>
                  </div>
                  <div className="stat">
                    <span className="label">Data Points</span>
                    <span className="value">{analysis.summary?.total_notes + analysis.summary?.total_resources || 0}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'simulations' && (
          <div className="simulations-view">
            {simulations.length === 0 ? (
              <div className="tab-empty">No simulations yet. Run a ROSE simulation to see results.</div>
            ) : (
              simulations.map((sim) => (
                <div key={sim.id} className="simulation-card">
                  <div className="sim-header">
                    <h3>ROSE Simulation</h3>
                    <span className="sim-meta">
                      {sim.run_count.toLocaleString()} runs · {sim.duration_ms}ms
                    </span>
                  </div>
                  <div className="sim-outcomes">
                    {sim.outcomes.map((outcome: any, i: number) => (
                      <div key={i} className="outcome">
                        <div className="outcome-header">
                          <span className="rank">#{outcome.rank}</span>
                          <span className="confidence">{outcome.confidence}%</span>
                        </div>
                        <h4>{outcome.scenario}</h4>
                        <p>{outcome.reasoning}</p>
                        {outcome.reflection && (
                          <div className="reflection">
                            <span className="reflection-icon">🔍</span>
                            <span>{outcome.reflection}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="sim-footer">
                    {new Date(sim.created_at).toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}
