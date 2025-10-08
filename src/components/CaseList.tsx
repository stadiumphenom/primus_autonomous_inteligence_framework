import { useState, useEffect } from 'react'
import { supabase, Case } from '../supabase'
import '../styles/CaseList.css'

interface CaseListProps {
  onSelectCase: (caseData: Case) => void
  selectedCaseId?: string
}

export default function CaseList({ onSelectCase, selectedCaseId }: CaseListProps) {
  const [cases, setCases] = useState<Case[]>([])
  const [loading, setLoading] = useState(true)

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

  if (loading) {
    return <div className="case-list loading">Loading cases...</div>
  }

  return (
    <div className="case-list">
      <h2>Cases</h2>
      {cases.length === 0 ? (
        <p className="empty">No cases yet. Create one with ⌘K</p>
      ) : (
        <ul>
          {cases.map((c) => (
            <li
              key={c.id}
              className={selectedCaseId === c.id ? 'selected' : ''}
              onClick={() => onSelectCase(c)}
            >
              <h3>{c.title}</h3>
              <span className={`status ${c.status}`}>{c.status}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
