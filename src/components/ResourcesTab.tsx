import { useState } from 'react'
import { Resource } from '../supabase'
import { scanData, summarizeResults } from '../services/api'
import { checkRateLimit, getRemainingTime } from '../services/rateLimit'
import { supabase } from '../supabase'
import '../styles/ResourcesTab.css'

interface ResourcesTabProps {
  caseId: string
  resources: Resource[]
  onRefresh: () => void
}

export default function ResourcesTab({ caseId, resources, onRefresh }: ResourcesTabProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [summarizing, setSummarizing] = useState(false)
  const [expandedResource, setExpandedResource] = useState<string | null>(null)

  const handleSearch = async () => {
    if (!searchQuery.trim()) return

    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.user) {
      alert('You must be logged in to search')
      return
    }

    if (!checkRateLimit(session.user.id, 'search', 3, 60000)) {
      const remainingTime = getRemainingTime(session.user.id, 'search')
      alert(`Rate limit exceeded. Please wait ${remainingTime} seconds before searching again.`)
      return
    }

    setSearching(true)
    try {
      await scanData(caseId, searchQuery)
      setSearchQuery('')
      onRefresh()
    } catch (error: any) {
      alert(`Search failed: ${error.message}`)
    } finally {
      setSearching(false)
    }
  }

  const handleSummarize = async () => {
    setSummarizing(true)
    try {
      await summarizeResults(caseId)
      onRefresh()
      alert('Summary generated and stored in Notes')
    } catch (error: any) {
      alert(`Summarization failed: ${error.message}`)
    } finally {
      setSummarizing(false)
    }
  }

  const toggleExpand = (resourceId: string) => {
    setExpandedResource(expandedResource === resourceId ? null : resourceId)
  }

  return (
    <div className="resources-tab">
      <div className="search-bar">
        <input
          type="text"
          placeholder="Search open data (e.g., wildfire data oregon)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          disabled={searching}
        />
        <button onClick={handleSearch} disabled={searching || !searchQuery.trim()}>
          {searching ? 'Searching...' : '🔍 Search'}
        </button>
        {resources.length > 0 && (
          <button onClick={handleSummarize} disabled={summarizing} className="summarize-btn">
            {summarizing ? 'Generating...' : '📊 Generate Summary'}
          </button>
        )}
      </div>

      <div className="resources-list">
        {resources.length === 0 ? (
          <p className="empty">No resources yet. Use the search bar above to find open data.</p>
        ) : (
          resources.map((resource) => (
            <div key={resource.id} className="resource-card">
              <div className="resource-header">
                <h3>{resource.title}</h3>
                <span className={`type ${resource.type}`}>{resource.type}</span>
              </div>

              <a href={resource.source} target="_blank" rel="noopener noreferrer" className="source-link">
                {resource.source}
              </a>

              {(resource.metadata as any)?.query && typeof (resource.metadata as any).query === 'string' && (
                <div className="query-tag">
                  Query: <strong>{(resource.metadata as any).query}</strong>
                </div>
              )}

              {(resource.content as any)?.snippet && typeof (resource.content as any).snippet === 'string' && (
                <p className="snippet">{(resource.content as any).snippet}</p>
              )}

              {(resource.content as any)?.count !== undefined && (
                <div className="count-badge">
                  {String((resource.content as any).count)} items found
                </div>
              )}

              <div className="resource-footer">
                <span className="date">{new Date(resource.created_at).toLocaleString()}</span>
                <button
                  onClick={() => toggleExpand(resource.id)}
                  className="toggle-btn"
                >
                  {expandedResource === resource.id ? '▼ Hide Details' : '▶ View Details'}
                </button>
              </div>

              {expandedResource === resource.id && (
                <div className="resource-details">
                  <h4>Full Data</h4>
                  <pre>{JSON.stringify(resource.content, null, 2)}</pre>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
