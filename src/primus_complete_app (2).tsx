import React, { useState, useEffect } from 'react';
import { Search, Plus, MapPin, Users, Clock, AlertCircle, FileText, TrendingUp, ChevronDown, ChevronUp, Download, ExternalLink, Trash2, Eye, Play } from 'lucide-react';

// ============================================================================
// ROSE SIMULATION ENGINE
// ============================================================================

class ROSESimulation {
  constructor(caseData) {
    this.resources = caseData.resources || [];
    this.notes = caseData.notes || [];
    this.caseName = caseData.caseName;
  }

  extractCaseData() {
    const data = {
      victim: this.extractVictimInfo(),
      timeline: this.buildTimeline(),
      locations: this.extractLocations(),
      people: this.extractPeople(),
      evidence: this.extractEvidence(),
      circumstances: this.extractCircumstances(),
      investigativeGaps: []
    };
    data.investigativeGaps = this.identifyGaps(data);
    return data;
  }

  getAllText() {
    const texts = [];
    this.resources.forEach(r => {
      if (r.content) texts.push(r.content);
      if (r.title) texts.push(r.title);
      if (r.url) texts.push(r.url);
    });
    this.notes.forEach(n => {
      if (n.content) texts.push(n.content);
      if (n.text) texts.push(n.text);
    });
    return texts.join(' ');
  }

  extractVictimInfo() {
    const victim = { name: null, age: null, lastSeen: null, description: {}, risks: [] };
    const allText = this.getAllText();
    
    const ageMatch = allText.match(/(\d+)[\s-]year[\s-]old/i);
    if (ageMatch) victim.age = parseInt(ageMatch[1]);

    const nameMatch = this.caseName?.match(/([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/);
    if (nameMatch) victim.name = nameMatch[1];

    const dateMatches = allText.match(/(?:disappeared|missing|last seen).*?(\d{4})/gi);
    if (dateMatches && dateMatches.length > 0) {
      const yearMatch = dateMatches[0].match(/(\d{4})/);
      if (yearMatch) victim.lastSeen = yearMatch[1];
    }

    if (victim.age && victim.age < 18) victim.risks.push('minor');
    if (allText.match(/ran away|runaway/i)) victim.risks.push('previous_runaway');
    if (allText.match(/depression|mental health/i)) victim.risks.push('mental_health');

    return victim;
  }

  buildTimeline() {
    const timeline = [];
    const allText = this.getAllText();
    const datePatterns = [
      /(?:on|at|around)\s+([A-Z][a-z]+\s+\d{1,2},?\s+\d{4})/g,
      /(\d{1,2}\/\d{1,2}\/\d{2,4})/g,
      /(\d{4}-\d{2}-\d{2})/g
    ];

    datePatterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(allText)) !== null) {
        const start = Math.max(0, match.index - 100);
        const end = Math.min(allText.length, match.index + 100);
        const context = allText.substring(start, end).trim();
        timeline.push({ date: match[1], event: context, confidence: 'extracted' });
      }
    });

    return timeline;
  }

  extractLocations() {
    const locations = new Set();
    const allText = this.getAllText();
    const patterns = [
      /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*),\s*(OR|Oregon|WA|Washington|CA|California)\b/g,
      /\b(Portland|Seattle|Salem|Eugene|Bend|Port Orford)\b/gi,
    ];

    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(allText)) !== null) {
        locations.add(match[1] + (match[2] ? ', ' + match[2] : ''));
      }
    });

    return Array.from(locations).map(loc => ({
      name: loc,
      relevance: (allText.match(new RegExp(loc, 'gi')) || []).length
    })).sort((a, b) => b.relevance - a.relevance);
  }

  extractPeople() {
    const people = new Set();
    const allText = this.getAllText();
    const patterns = [
      /(?:mother|father|parent|brother|sister|friend|witness)\s+(?:named\s+)?([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/gi,
    ];

    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(allText)) !== null) {
        if (match[1] && match[1].length > 3) people.add(match[1]);
      }
    });

    return Array.from(people).map(person => ({ name: person, role: 'Unknown' }));
  }

  extractEvidence() {
    const evidence = [];
    const allText = this.getAllText();
    const evidencePatterns = [
      /(?:found|discovered|recovered)\s+([a-z\s]+(?:clothing|backpack|bicycle|phone|wallet|keys))/gi,
    ];

    evidencePatterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(allText)) !== null) {
        evidence.push({ description: match[1].trim(), type: 'physical', strength: 'moderate' });
      }
    });

    return evidence;
  }

  extractCircumstances() {
    const allText = this.getAllText();
    const circumstances = {
      timeOfDay: null,
      weather: null,
      activity: null,
      behaviorChanges: []
    };

    const timeMatch = allText.match(/(?:at|around)\s+(\d{1,2}(?::\d{2})?\s*(?:AM|PM|am|pm))/i);
    if (timeMatch) circumstances.timeOfDay = timeMatch[1];

    if (allText.match(/(?:acting|seemed|appeared)\s+(strange|different|upset|withdrawn)/i)) {
      circumstances.behaviorChanges.push('behavioral_change_noted');
    }

    return circumstances;
  }

  identifyGaps(data) {
    const gaps = [];
    if (!data.victim.lastSeen) gaps.push({ type: 'critical', gap: 'Last seen date/time unclear', impact: 'Unable to establish precise timeline' });
    if (data.locations.length === 0) gaps.push({ type: 'critical', gap: 'No specific locations identified', impact: 'Cannot establish search area' });
    if (data.people.length === 0) gaps.push({ type: 'high', gap: 'No witnesses or contacts identified', impact: 'Limited investigative leads' });
    if (data.evidence.length === 0) gaps.push({ type: 'medium', gap: 'No physical evidence documented', impact: 'Relying solely on witness testimony' });
    return gaps;
  }

  generateHypotheses(caseData) {
    const hypotheses = [
      this.analyzeRunawayScenario(caseData),
      this.analyzeAbductionScenario(caseData),
      this.analyzeAccidentScenario(caseData),
      this.analyzeKnownPersonScenario(caseData)
    ];
    return hypotheses.sort((a, b) => b.confidence - a.confidence);
  }

  analyzeRunawayScenario(data) {
    let confidence = 30;
    const supporting = [];
    const contradicting = [];

    if (data.victim.age >= 12 && data.victim.age <= 17) {
      confidence += 15;
      supporting.push(`Age ${data.victim.age} is common runaway demographic`);
    }
    if (data.victim.risks.includes('previous_runaway')) {
      confidence += 20;
      supporting.push('History of previous runaway attempts');
    }
    if (data.victim.age < 12) {
      confidence -= 20;
      contradicting.push('Age too young for typical runaway');
    }

    return {
      theory: 'Voluntary Departure (Runaway)',
      confidence: Math.max(0, Math.min(100, confidence)),
      supporting,
      contradicting,
      nextSteps: [
        'Check bus/train stations within 100-mile radius',
        'Review social media and online activity',
        'Interview school friends about plans or statements',
        'Check runaway shelters in nearby cities'
      ],
      searchFocus: 'Urban areas, transportation hubs, known hangouts'
    };
  }

  analyzeAbductionScenario(data) {
    let confidence = 20;
    const supporting = [];
    const contradicting = [];

    if (data.circumstances.timeOfDay?.match(/evening|night/i)) {
      confidence += 15;
      supporting.push('Disappearance during high-risk time period');
    }
    if (data.locations.some(loc => loc.name.match(/park|parking|isolated/i))) {
      confidence += 15;
      supporting.push('Location consistent with stranger abduction risk');
    }
    if (data.victim.risks.includes('previous_runaway')) {
      confidence -= 15;
      contradicting.push('History of running away suggests voluntary departure');
    }

    return {
      theory: 'Stranger Abduction',
      confidence: Math.max(0, Math.min(100, confidence)),
      supporting,
      contradicting,
      nextSteps: [
        'Review registered sex offenders in area',
        'Check for similar cases in region/timeframe',
        'Canvas neighborhood for suspicious vehicles',
        'Expand search radius significantly'
      ],
      searchFocus: 'Roadside areas, remote locations, abandoned buildings within 50+ miles'
    };
  }

  analyzeAccidentScenario(data) {
    let confidence = 15;
    const supporting = [];
    const contradicting = [];

    if (data.locations.some(loc => loc.name.match(/river|creek|water|forest|mountain|cliff/i))) {
      confidence += 25;
      supporting.push('Proximity to natural hazards');
    }
    if (!data.evidence.some(e => e.type === 'violence')) {
      confidence += 10;
      supporting.push('No evidence of foul play');
    }

    return {
      theory: 'Accident/Misadventure',
      confidence: Math.max(0, Math.min(100, confidence)),
      supporting,
      contradicting,
      nextSteps: [
        'Search bodies of water with dive teams',
        'Use K9 units in wooded/wilderness areas',
        'Check abandoned wells, mines, structures',
        'Deploy drones for aerial search of difficult terrain'
      ],
      searchFocus: 'Natural hazards, water features, dense vegetation, steep terrain'
    };
  }

  analyzeKnownPersonScenario(data) {
    let confidence = 25;
    const supporting = [];
    const contradicting = [];

    if (data.people.length > 0) {
      confidence += 20;
      supporting.push(`${data.people.length} known persons in victim's circle`);
    }

    return {
      theory: 'Harm by Known Person',
      confidence: Math.max(0, Math.min(100, confidence)),
      supporting,
      contradicting,
      nextSteps: [
        'Re-interview all known associates',
        'Verify alibis of persons last seen with victim',
        'Review relationships for conflicts or concerns',
        'Check known persons properties and vehicles'
      ],
      searchFocus: 'Properties of known associates, frequently visited locations'
    };
  }

  async runSimulation(iterations = 10000) {
    const startTime = Date.now();
    const caseData = this.extractCaseData();
    const hypotheses = this.generateHypotheses(caseData);
    const refinedHypotheses = this.monteCarloRefinement(hypotheses, iterations);
    const duration = Date.now() - startTime;

    return {
      iterations,
      duration,
      timestamp: new Date().toISOString(),
      caseData,
      hypotheses: refinedHypotheses.slice(0, 5),
      recommendations: this.generateRecommendations(refinedHypotheses, caseData),
      investigativeGaps: caseData.investigativeGaps
    };
  }

  monteCarloRefinement(hypotheses, iterations) {
    const dataQuality = Math.min(50 + this.resources.length * 5 + this.notes.length * 2, 100);
    const qualityModifier = dataQuality / 100;

    return hypotheses.map(hyp => {
      let totalConfidence = 0;
      for (let i = 0; i < Math.min(iterations, 1000); i++) {
        const variance = (Math.random() - 0.5) * 20 * (1 - qualityModifier);
        totalConfidence += Math.max(0, Math.min(100, hyp.confidence + variance));
      }
      const refinedConfidence = Math.round(totalConfidence / Math.min(iterations, 1000));

      return {
        ...hyp,
        confidence: refinedConfidence,
        dataQuality: Math.round(dataQuality),
        certaintyLevel: refinedConfidence >= 70 ? 'HIGH' : refinedConfidence >= 50 ? 'MODERATE' : refinedConfidence >= 30 ? 'LOW' : 'VERY LOW'
      };
    });
  }

  generateRecommendations(hypotheses, caseData) {
    const recommendations = [];
    const topHypothesis = hypotheses[0];

    recommendations.push({
      priority: 'CRITICAL',
      category: 'Immediate Search',
      action: `Focus search efforts on: ${topHypothesis.searchFocus}`,
      rationale: `Top hypothesis (${topHypothesis.confidence}% confidence): ${topHypothesis.theory}`
    });

    caseData.investigativeGaps.filter(gap => gap.type === 'critical').forEach(gap => {
      recommendations.push({
        priority: 'HIGH',
        category: 'Information Gap',
        action: `Resolve: ${gap.gap}`,
        rationale: gap.impact
      });
    });

    hypotheses.slice(0, 3).forEach((hyp, idx) => {
      hyp.nextSteps.slice(0, 2).forEach(step => {
        recommendations.push({
          priority: idx === 0 ? 'HIGH' : 'MEDIUM',
          category: hyp.theory,
          action: step,
          rationale: `${hyp.confidence}% confidence in this scenario`
        });
      });
    });

    return recommendations.slice(0, 10);
  }
}

// ============================================================================
// MAIN APP COMPONENT
// ============================================================================

const PrimusApp = () => {
  const [cases, setCases] = useState([]);
  const [activeCase, setActiveCase] = useState(null);
  const [view, setView] = useState('dashboard'); // dashboard, case, simulation
  const [simulationResults, setSimulationResults] = useState(null);
  const [showAddResource, setShowAddResource] = useState(false);
  const [showAddNote, setShowAddNote] = useState(false);
  const [expandedHypothesis, setExpandedHypothesis] = useState(0);

  // Initialize with sample case
  useEffect(() => {
    const sampleCase = {
      id: '1',
      name: 'Jeremy Bright',
      status: 'ACTIVE',
      created: new Date().toISOString(),
      resources: [
        {
          id: '1',
          type: 'url',
          title: 'Missing Person Report',
          url: 'https://unsolved.com/gallery/jeremy-bright/',
          content: 'Jeremy Bright, 14-year-old boy, disappeared June 1986 from Port Orford, Oregon. Last seen riding bicycle near coastal area.'
        }
      ],
      notes: [
        { id: '1', content: 'Jeremy was last seen riding his bicycle near the coast', timestamp: new Date().toISOString() },
        { id: '2', content: 'No signs of struggle found at last known location', timestamp: new Date().toISOString() }
      ]
    };
    setCases([sampleCase]);
  }, []);

  const createCase = () => {
    const newCase = {
      id: Date.now().toString(),
      name: 'New Case',
      status: 'ACTIVE',
      created: new Date().toISOString(),
      resources: [],
      notes: []
    };
    setCases([...cases, newCase]);
    setActiveCase(newCase);
    setView('case');
  };

  const addResource = (type, title, url, content) => {
    if (!activeCase) return;
    const resource = {
      id: Date.now().toString(),
      type,
      title,
      url,
      content,
      added: new Date().toISOString()
    };
    const updatedCase = {
      ...activeCase,
      resources: [...activeCase.resources, resource]
    };
    setActiveCase(updatedCase);
    setCases(cases.map(c => c.id === activeCase.id ? updatedCase : c));
    setShowAddResource(false);
  };

  const addNote = (content) => {
    if (!activeCase) return;
    const note = {
      id: Date.now().toString(),
      content,
      timestamp: new Date().toISOString()
    };
    const updatedCase = {
      ...activeCase,
      notes: [...activeCase.notes, note]
    };
    setActiveCase(updatedCase);
    setCases(cases.map(c => c.id === activeCase.id ? updatedCase : c));
    setShowAddNote(false);
  };

  const runSimulation = async () => {
    if (!activeCase) return;
    const simulation = new ROSESimulation({
      caseName: activeCase.name,
      resources: activeCase.resources,
      notes: activeCase.notes
    });
    const results = await simulation.runSimulation(10000);
    setSimulationResults(results);
    setView('simulation');
  };

  const deleteResource = (resourceId) => {
    if (!activeCase) return;
    const updatedCase = {
      ...activeCase,
      resources: activeCase.resources.filter(r => r.id !== resourceId)
    };
    setActiveCase(updatedCase);
    setCases(cases.map(c => c.id === activeCase.id ? updatedCase : c));
  };

  const deleteNote = (noteId) => {
    if (!activeCase) return;
    const updatedCase = {
      ...activeCase,
      notes: activeCase.notes.filter(n => n.id !== noteId)
    };
    setActiveCase(updatedCase);
    setCases(cases.map(c => c.id === activeCase.id ? updatedCase : c));
  };

  const exportCase = () => {
    if (!activeCase) return;
    const dataStr = JSON.stringify(activeCase, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `case-${activeCase.name.replace(/\s+/g, '-')}-${Date.now()}.json`;
    link.click();
  };

  const getConfidenceColor = (confidence) => {
    if (confidence >= 70) return 'text-green-600 bg-green-50 border-green-200';
    if (confidence >= 50) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    if (confidence >= 30) return 'text-orange-600 bg-orange-50 border-orange-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const getPriorityColor = (priority) => {
    if (priority === 'CRITICAL') return 'bg-red-100 text-red-800 border-red-300';
    if (priority === 'HIGH') return 'bg-orange-100 text-orange-800 border-orange-300';
    if (priority === 'MEDIUM') return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    return 'bg-blue-100 text-blue-800 border-blue-300';
  };

  // ============================================================================
  // DASHBOARD VIEW
  // ============================================================================

  if (view === 'dashboard') {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-blue-900 text-white p-6">
          <h1 className="text-3xl font-bold">PRIMUS Intelligence Platform</h1>
          <p className="text-blue-200 mt-1">Missing Persons Investigation System</p>
        </div>

        <div className="max-w-7xl mx-auto p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Cases</h2>
            <button
              onClick={createCase}
              className="flex items-center bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Case
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cases.map(c => (
              <div
                key={c.id}
                onClick={() => { setActiveCase(c); setView('case'); }}
                className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md cursor-pointer border border-gray-200"
              >
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xl font-semibold text-gray-900">{c.name}</h3>
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${
                    c.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    {c.status}
                  </span>
                </div>
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex items-center">
                    <FileText className="w-4 h-4 mr-2" />
                    {c.resources.length} Resources
                  </div>
                  <div className="flex items-center">
                    <Clock className="w-4 h-4 mr-2" />
                    {c.notes.length} Notes
                  </div>
                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 mr-2" />
                    Created {new Date(c.created).toLocaleDateString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // CASE VIEW
  // ============================================================================

  if (view === 'case' && activeCase) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-blue-900 text-white p-6">
          <button
            onClick={() => setView('dashboard')}
            className="text-blue-200 hover:text-white mb-2"
          >
            ← Back to Dashboard
          </button>
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold">{activeCase.name}</h1>
              <p className="text-blue-200 mt-1">Case ID: {activeCase.id}</p>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={exportCase}
                className="flex items-center bg-blue-700 text-white px-4 py-2 rounded-lg hover:bg-blue-800"
              >
                <Download className="w-4 h-4 mr-2" />
                Export
              </button>
              <button
                onClick={runSimulation}
                className="flex items-center bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
              >
                <Play className="w-4 h-4 mr-2" />
                Run Simulation
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Resources Section */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-900">Resources ({activeCase.resources.length})</h2>
                <button
                  onClick={() => setShowAddResource(true)}
                  className="flex items-center bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add
                </button>
              </div>

              {showAddResource && (
                <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                  <input
                    type="text"
                    placeholder="Title"
                    id="resourceTitle"
                    className="w-full mb-2 p-2 border rounded"
                  />
                  <input
                    type="text"
                    placeholder="URL"
                    id="resourceUrl"
                    className="w-full mb-2 p-2 border rounded"
                  />
                  <textarea
                    placeholder="Content or description"
                    id="resourceContent"
                    className="w-full mb-2 p-2 border rounded h-24"
                  />
                  <div className="flex space-x-2">
                    <button
                      onClick={() => {
                        const title = document.getElementById('resourceTitle').value;
                        const url = document.getElementById('resourceUrl').value;
                        const content = document.getElementById('resourceContent').value;
                        if (title && (url || content)) {
                          addResource('url', title, url, content);
                        }
                      }}
                      className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setShowAddResource(false)}
                      className="bg-gray-300 text-gray-700 px-3 py-1 rounded text-sm hover:bg-gray-400"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2 max-h-96 overflow-y-auto">
                {activeCase.resources.map(resource => (
                  <div key={resource.id} className="border rounded-lg p-3 hover:bg-gray-50">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center mb-1">
                          <ExternalLink className="w-4 h-4 text-blue-600 mr-2" />
                          <h3 className="font-semibold text-gray-900">{resource.title}</h3>
                        </div>
                        {resource.url && (
                          <a href={resource.url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline block mb-1">
                            {resource.url}
                          </a>
                        )}
                        {resource.content && (
                          <p className="text-sm text-gray-600 line-clamp-2">{resource.content}</p>
                        )}
                      </div>
                      <button
                        onClick={() => deleteResource(resource.id)}
                        className="text-red-600 hover:text-red-800 ml-2"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Notes Section */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-900">Notes ({activeCase.notes.length})</h2>
                <button
                  onClick={() => setShowAddNote(true)}
                  className="flex items-center bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add
                </button>
              </div>

              {showAddNote && (
                <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                  <textarea
                    placeholder="Enter note..."
                    id="noteContent"
                    className="w-full mb-2 p-2 border rounded h-24"
                  />
                  <div className="flex space-x-2">
                    <button
                      onClick={() => {
                        const content = document.getElementById('noteContent').value;
                        if (content) addNote(content);
                      }}
                      className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setShowAddNote(false)}
                      className="bg-gray-300 text-gray-700 px-3 py-1 rounded text-sm hover:bg-gray-400"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2 max-h-96 overflow-y-auto">
                {activeCase.notes.map(note => (
                  <div key={note.id} className="border rounded-lg p-3 hover:bg-gray-50">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <p className="text-gray-700 mb-1">{note.content}</p>
                        <p className="text-xs text-gray-500">{new Date(note.timestamp).toLocaleString()}</p>
                      </div>
                      <button
                        onClick={() => deleteNote(note.id)}
                        className="text-red-600 hover:text-red-800 ml-2"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // SIMULATION RESULTS VIEW
  // ============================================================================

  if (view === 'simulation' && simulationResults) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-blue-900 text-white p-6">
          <button
            onClick={() => setView('case')}
            className="text-blue-200 hover:text-white mb-2"
          >
            ← Back to Case
          </button>
          <h1 className="text-3xl font-bold">ROSE Simulation Results</h1>
          <p className="text-blue-200 mt-1">Case: {activeCase.name}</p>
        </div>

        <div className="max-w-7xl mx-auto p-6">
          {/* Summary Stats */}
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <div className="grid grid-cols-4 gap-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center text-gray-600 mb-1">
                  <Clock className="w-4 h-4 mr-2" />
                  <span className="text-sm">Duration</span>
                </div>
                <div className="text-xl font-semibold text-gray-900">{simulationResults.duration}ms</div>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center text-gray-600 mb-1">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  <span className="text-sm">Data Quality</span>
                </div>
                <div className="text-xl font-semibold text-gray-900">{simulationResults.hypotheses[0]?.dataQuality || 0}%</div>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center text-gray-600 mb-1">
                  <MapPin className="w-4 h-4 mr-2" />
                  <span className="text-sm">Locations</span>
                </div>
                <div className="text-xl font-semibold text-gray-900">{simulationResults.caseData.locations.length}</div>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center text-gray-600 mb-1">
                  <Users className="w-4 h-4 mr-2" />
                  <span className="text-sm">People</span>
                </div>
                <div className="text-xl font-semibold text-gray-900">{simulationResults.caseData.people.length}</div>
              </div>
            </div>
          </div>

          {/* Hypotheses */}
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Top Hypotheses</h2>
            <div className="space-y-4">
              {simulationResults.hypotheses.map((hypothesis, index) => (
                <div
                  key={index}
                  className={`border rounded-lg overflow-hidden ${getConfidenceColor(hypothesis.confidence)}`}
                >
                  <button
                    onClick={() => setExpandedHypothesis(expandedHypothesis === index ? -1 : index)}
                    className="w-full p-4 flex items-center justify-between hover:bg-opacity-50 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="text-3xl font-bold">{index + 1}</div>
                      <div className="text-left">
                        <h3 className="font-semibold text-lg">{hypothesis.theory}</h3>
                        <p className="text-sm opacity-75">
                          {hypothesis.confidence}% confidence • {hypothesis.certaintyLevel}
                        </p>
                      </div>
                    </div>
                    {expandedHypothesis === index ? (
                      <ChevronUp className="w-5 h-5" />
                    ) : (
                      <ChevronDown className="w-5 h-5" />
                    )}
                  </button>

                  {expandedHypothesis === index && (
                    <div className="px-4 pb-4 space-y-4 bg-white">
                      {/* Supporting Factors */}
                      {hypothesis.supporting.length > 0 && (
                        <div>
                          <h4 className="font-semibold text-green-700 mb-2">✓ Supporting Factors</h4>
                          <ul className="space-y-1">
                            {hypothesis.supporting.map((factor, i) => (
                              <li key={i} className="text-sm text-gray-700 pl-4">• {factor}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Contradicting Factors */}
                      {hypothesis.contradicting.length > 0 && (
                        <div>
                          <h4 className="font-semibold text-red-700 mb-2">✗ Contradicting Factors</h4>
                          <ul className="space-y-1">
                            {hypothesis.contradicting.map((factor, i) => (
                              <li key={i} className="text-sm text-gray-700 pl-4">• {factor}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Search Focus */}
                      <div className="bg-blue-50 rounded p-3">
                        <div className="flex items-start">
                          <Search className="w-4 h-4 text-blue-600 mt-0.5 mr-2 flex-shrink-0" />
                          <div>
                            <div className="font-semibold text-blue-900 text-sm">Search Focus</div>
                            <div className="text-sm text-blue-800">{hypothesis.searchFocus}</div>
                          </div>
                        </div>
                      </div>

                      {/* Next Steps */}
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2">Recommended Next Steps</h4>
                        <ol className="space-y-2">
                          {hypothesis.nextSteps.map((step, i) => (
                            <li key={i} className="text-sm text-gray-700 flex items-start">
                              <span className="bg-gray-200 rounded-full w-5 h-5 flex items-center justify-center text-xs font-semibold mr-2 flex-shrink-0 mt-0.5">
                                {i + 1}
                              </span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Recommendations */}
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Priority Recommendations</h2>
            <div className="space-y-3">
              {simulationResults.recommendations.map((rec, index) => (
                <div key={index} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start space-x-3">
                    <span className={`px-2 py-1 rounded text-xs font-semibold border ${getPriorityColor(rec.priority)}`}>
                      {rec.priority}
                    </span>
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900 mb-1">{rec.category}</div>
                      <div className="text-gray-700 mb-2">{rec.action}</div>
                      <div className="text-sm text-gray-500 italic">{rec.rationale}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Investigative Gaps */}
          {simulationResults.investigativeGaps.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Investigative Gaps</h2>
              <div className="space-y-4">
                {simulationResults.investigativeGaps.map((gap, index) => (
                  <div key={index} className={`rounded-lg p-4 ${
                    gap.type === 'critical' ? 'bg-red-50 border-l-4 border-red-500' :
                    gap.type === 'high' ? 'bg-orange-50 border-l-4 border-orange-500' :
                    'bg-yellow-50 border-l-4 border-yellow-500'
                  }`}>
                    <div className="flex items-start">
                      <AlertCircle className="w-5 h-5 mt-0.5 mr-3 flex-shrink-0 text-red-600" />
                      <div className="flex-1">
                        <div className="flex items-center mb-2">
                          <span className="font-semibold text-gray-900">{gap.gap}</span>
                          <span className="ml-2 px-2 py-0.5 bg-white rounded text-xs font-medium uppercase">
                            {gap.type}
                          </span>
                        </div>
                        <div className="text-sm text-gray-700">
                          <span className="font-medium">Impact:</span> {gap.impact}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
};

// Calendar icon component (simple replacement)
const Calendar = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

export default PrimusApp;