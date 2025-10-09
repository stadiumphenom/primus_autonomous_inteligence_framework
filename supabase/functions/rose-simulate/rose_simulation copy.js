// ============================================================================
// ROSE SIMULATION - CASE ANALYSIS ENGINE
// ============================================================================

class ROSESimulation {
  constructor(caseData) {
    this.resources = caseData.resources || [];
    this.notes = caseData.notes || [];
    this.entities = caseData.entities || [];
    this.caseId = caseData.caseId;
    this.caseName = caseData.caseName;
  }

  // ============================================================================
  // DATA EXTRACTION
  // ============================================================================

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

  extractVictimInfo() {
    const victim = {
      name: null,
      age: null,
      lastSeen: null,
      description: {},
      risks: []
    };

    // Parse from resources and notes
    const allText = this.getAllText();
    
    // Extract age
    const ageMatch = allText.match(/(\d+)[\s-]year[\s-]old/i);
    if (ageMatch) victim.age = parseInt(ageMatch[1]);

    // Extract name from case title or content
    const nameMatch = this.caseName?.match(/^([A-Z][a-z]+\s[A-Z][a-z]+)/);
    if (nameMatch) victim.name = nameMatch[1];

    // Extract last seen date
    const dateMatches = allText.match(/(?:disappeared|missing|last seen).*?(\d{4})/gi);
    if (dateMatches && dateMatches.length > 0) {
      const yearMatch = dateMatches[0].match(/(\d{4})/);
      if (yearMatch) victim.lastSeen = yearMatch[1];
    }

    // Risk assessment
    if (victim.age && victim.age < 18) victim.risks.push('minor');
    if (allText.match(/ran away|runaway/i)) victim.risks.push('previous_runaway');
    if (allText.match(/depression|mental health/i)) victim.risks.push('mental_health');

    return victim;
  }

  buildTimeline() {
    const timeline = [];
    const allText = this.getAllText();

    // Extract date patterns
    const datePatterns = [
      /(?:on|at|around)\s+([A-Z][a-z]+\s+\d{1,2},?\s+\d{4})/g,
      /(\d{1,2}\/\d{1,2}\/\d{2,4})/g,
      /(\d{4}-\d{2}-\d{2})/g
    ];

    datePatterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(allText)) !== null) {
        const context = this.getContext(allText, match.index, 100);
        timeline.push({
          date: match[1],
          event: context,
          confidence: 'extracted'
        });
      }
    });

    // Sort by date if possible
    return timeline.sort((a, b) => {
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);
      return dateA - dateB;
    });
  }

  extractLocations() {
    const locations = new Set();
    const allText = this.getAllText();

    // Common location patterns
    const patterns = [
      /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*),\s*(OR|Oregon|WA|Washington|CA|California)\b/g,
      /\b(Portland|Seattle|Salem|Eugene|Bend)\b/gi,
      /\b([A-Z][a-z]+\s+(?:Street|Avenue|Road|Boulevard|Lane|Drive))\b/g,
      /\bnear\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/gi
    ];

    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(allText)) !== null) {
        locations.add(match[1] + (match[2] ? ', ' + match[2] : ''));
      }
    });

    return Array.from(locations).map(loc => ({
      name: loc,
      relevance: this.calculateLocationRelevance(loc, allText)
    })).sort((a, b) => b.relevance - a.relevance);
  }

  extractPeople() {
    const people = new Set();
    const allText = this.getAllText();

    // Extract people mentioned
    const patterns = [
      /(?:mother|father|parent|brother|sister|friend|witness|neighbor)\s+(?:named\s+)?([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/gi,
      /([A-Z][a-z]+\s+[A-Z][a-z]+)\s+(?:said|reported|stated|told|witnessed)/g
    ];

    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(allText)) !== null) {
        if (match[1] && match[1].length > 3) {
          people.add(match[1]);
        }
      }
    });

    return Array.from(people).map(person => ({
      name: person,
      role: this.determineRole(person, allText)
    }));
  }

  extractEvidence() {
    const evidence = [];
    const allText = this.getAllText();

    // Evidence keywords
    const evidencePatterns = [
      /(?:found|discovered|recovered)\s+([a-z\s]+(?:clothing|backpack|bicycle|phone|wallet|keys))/gi,
      /(?:witness reported|saw)\s+([^.]{20,100})/gi,
      /(?:evidence of|signs of)\s+([^.]{10,80})/gi
    ];

    evidencePatterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(allText)) !== null) {
        evidence.push({
          description: match[1].trim(),
          type: this.categorizeEvidence(match[1]),
          strength: this.assessEvidenceStrength(match[1])
        });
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
      companions: [],
      behaviorChanges: []
    };

    // Time of day
    const timeMatch = allText.match(/(?:at|around)\s+(\d{1,2}(?::\d{2})?\s*(?:AM|PM|am|pm))/i);
    if (timeMatch) circumstances.timeOfDay = timeMatch[1];

    // Activity at time of disappearance
    const activityMatch = allText.match(/(?:was|while)\s+(walking|riding|playing|going to|at)\s+([^.]{10,50})/i);
    if (activityMatch) circumstances.activity = activityMatch[0];

    // Behavioral changes
    if (allText.match(/(?:acting|seemed|appeared)\s+(strange|different|upset|withdrawn)/i)) {
      circumstances.behaviorChanges.push('behavioral_change_noted');
    }

    return circumstances;
  }

  identifyGaps(data) {
    const gaps = [];

    if (!data.victim.lastSeen) {
      gaps.push({
        type: 'critical',
        gap: 'Last seen date/time unclear',
        impact: 'Unable to establish precise timeline'
      });
    }

    if (data.locations.length === 0) {
      gaps.push({
        type: 'critical',
        gap: 'No specific locations identified',
        impact: 'Cannot establish search area'
      });
    }

    if (data.people.length === 0) {
      gaps.push({
        type: 'high',
        gap: 'No witnesses or contacts identified',
        impact: 'Limited investigative leads'
      });
    }

    if (data.evidence.length === 0) {
      gaps.push({
        type: 'medium',
        gap: 'No physical evidence documented',
        impact: 'Relying solely on witness testimony'
      });
    }

    if (!data.circumstances.timeOfDay) {
      gaps.push({
        type: 'medium',
        gap: 'Time of disappearance not established',
        impact: 'Cannot analyze temporal patterns'
      });
    }

    return gaps;
  }

  // ============================================================================
  // HYPOTHESIS GENERATION
  // ============================================================================

  generateHypotheses(caseData) {
    const hypotheses = [];

    // Hypothesis 1: Voluntary Departure (Runaway)
    hypotheses.push(this.analyzeRunawayScenario(caseData));

    // Hypothesis 2: Abduction by Stranger
    hypotheses.push(this.analyzeAbductionScenario(caseData));

    // Hypothesis 3: Harm by Known Person
    hypotheses.push(this.analyzeKnownPersonScenario(caseData));

    // Hypothesis 4: Accident/Misadventure
    hypotheses.push(this.analyzeAccidentScenario(caseData));

    // Hypothesis 5: Family Involvement
    hypotheses.push(this.analyzeFamilyScenario(caseData));

    // Sort by confidence
    return hypotheses.sort((a, b) => b.confidence - a.confidence);
  }

  analyzeRunawayScenario(data) {
    let confidence = 30; // baseline for minors
    const supporting = [];
    const contradicting = [];

    // Supporting factors
    if (data.victim.age >= 12 && data.victim.age <= 17) {
      confidence += 15;
      supporting.push(`Age ${data.victim.age} is common runaway demographic`);
    }

    if (data.victim.risks.includes('previous_runaway')) {
      confidence += 20;
      supporting.push('History of previous runaway attempts');
    }

    if (data.victim.risks.includes('mental_health')) {
      confidence += 10;
      supporting.push('Mental health concerns documented');
    }

    if (data.circumstances.behaviorChanges.length > 0) {
      confidence += 10;
      supporting.push('Behavioral changes noted before disappearance');
    }

    // Contradicting factors
    if (data.victim.age < 12) {
      confidence -= 20;
      contradicting.push('Age too young for typical runaway');
    }

    if (data.evidence.some(e => e.type === 'violence')) {
      confidence -= 25;
      contradicting.push('Evidence suggests violence');
    }

    if (data.circumstances.timeOfDay?.includes('night')) {
      confidence -= 10;
      contradicting.push('Nighttime disappearance less consistent with runaway');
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
        'Check runaway shelters in nearby cities',
        'Review phone records if available'
      ],
      searchFocus: 'Urban areas, transportation hubs, known hangouts'
    };
  }

  analyzeAbductionScenario(data) {
    let confidence = 20; // baseline
    const supporting = [];
    const contradicting = [];

    // Supporting factors
    if (data.evidence.some(e => e.type === 'violence' || e.type === 'struggle')) {
      confidence += 30;
      supporting.push('Evidence of struggle or violence');
    }

    if (data.circumstances.timeOfDay?.match(/evening|night/i)) {
      confidence += 15;
      supporting.push('Disappearance during high-risk time period');
    }

    if (data.locations.some(loc => loc.name.match(/park|parking|isolated/i))) {
      confidence += 15;
      supporting.push('Location consistent with stranger abduction risk');
    }

    if (!data.circumstances.behaviorChanges.length) {
      confidence += 10;
      supporting.push('No behavioral changes suggesting planning');
    }

    // Contradicting factors
    if (data.victim.risks.includes('previous_runaway')) {
      confidence -= 15;
      contradicting.push('History of running away suggests voluntary departure');
    }

    if (data.people.length > 0 && data.circumstances.companions.length > 0) {
      confidence -= 15;
      contradicting.push('Was with others at time of disappearance');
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
        'Review surveillance footage from nearby businesses',
        'Expand search radius significantly'
      ],
      searchFocus: 'Roadside areas, remote locations, abandoned buildings within 50+ miles'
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

    if (data.circumstances.companions.length > 0) {
      confidence += 15;
      supporting.push('Was with specific individuals before disappearance');
    }

    if (data.victim.risks.includes('family_conflict')) {
      confidence += 15;
      supporting.push('Family conflict documented');
    }

    // Check for delayed reporting
    const allText = this.getAllText();
    if (allText.match(/(?:not reported|delayed|hours later)/i)) {
      confidence += 20;
      supporting.push('Delayed reporting may indicate known person involvement');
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
        'Check known persons properties and vehicles',
        'Analyze communication records between victim and associates'
      ],
      searchFocus: 'Properties of known associates, frequently visited locations'
    };
  }

  analyzeAccidentScenario(data) {
    let confidence = 15;
    const supporting = [];
    const contradicting = [];

    // Check for hazardous locations
    if (data.locations.some(loc => loc.name.match(/river|creek|water|forest|mountain|cliff/i))) {
      confidence += 25;
      supporting.push('Proximity to natural hazards');
    }

    if (data.circumstances.activity?.match(/hiking|swimming|exploring|bike|riding/i)) {
      confidence += 20;
      supporting.push('Activity associated with accident risk');
    }

    if (data.circumstances.weather?.match(/storm|rain|cold|snow/i)) {
      confidence += 15;
      supporting.push('Weather conditions increased risk');
    }

    if (!data.evidence.some(e => e.type === 'violence')) {
      confidence += 10;
      supporting.push('No evidence of foul play');
    }

    // Contradicting
    if (data.locations.every(loc => !loc.name.match(/river|water|forest|mountain/i))) {
      confidence -= 20;
      contradicting.push('No hazardous terrain in area');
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
        'Review topographical maps for hazards',
        'Deploy drones for aerial search of difficult terrain'
      ],
      searchFocus: 'Natural hazards, water features, dense vegetation, steep terrain'
    };
  }

  analyzeFamilyScenario(data) {
    let confidence = 10;
    const supporting = [];
    const contradicting = [];

    if (data.victim.age < 10) {
      confidence += 15;
      supporting.push('Young age increases family involvement probability');
    }

    const allText = this.getAllText();
    if (allText.match(/custody|divorce|separated/i)) {
      confidence += 30;
      supporting.push('Custody dispute documented');
    }

    if (allText.match(/cps|child protective|abuse|neglect/i)) {
      confidence += 25;
      supporting.push('Child welfare concerns present');
    }

    return {
      theory: 'Family Abduction/Involvement',
      confidence: Math.max(0, Math.min(100, confidence)),
      supporting,
      contradicting,
      nextSteps: [
        'Verify whereabouts of non-custodial parent',
        'Check extended family members locations',
        'Review custody agreements and court records',
        'Monitor family social media and communications',
        'Check border crossings if international concern'
      ],
      searchFocus: 'Family member residences, international borders if applicable'
    };
  }

  // ============================================================================
  // SIMULATION EXECUTION
  // ============================================================================

  async runSimulation(iterations = 10000) {
    const startTime = Date.now();
    
    // Extract all case data
    const caseData = this.extractCaseData();
    
    // Generate hypotheses
    const hypotheses = this.generateHypotheses(caseData);
    
    // Calculate confidence through monte carlo if needed
    const refinedHypotheses = this.monteCarloRefinement(hypotheses, iterations);
    
    const duration = Date.now() - startTime;

    return {
      iterations,
      duration,
      timestamp: new Date().toISOString(),
      caseData,
      hypotheses: refinedHypotheses.slice(0, 5), // Top 5
      recommendations: this.generateRecommendations(refinedHypotheses, caseData),
      investigativeGaps: caseData.investigativeGaps
    };
  }

  monteCarloRefinement(hypotheses, iterations) {
    // Simulate uncertainty by running confidence calculations multiple times
    // with slight variations to account for data quality
    
    const dataQuality = this.calculateDataQuality();
    const qualityModifier = dataQuality / 100;

    return hypotheses.map(hyp => {
      let totalConfidence = 0;
      
      for (let i = 0; i < Math.min(iterations, 1000); i++) {
        // Add random variation based on data quality
        const variance = (Math.random() - 0.5) * 20 * (1 - qualityModifier);
        totalConfidence += Math.max(0, Math.min(100, hyp.confidence + variance));
      }

      const refinedConfidence = Math.round(totalConfidence / Math.min(iterations, 1000));

      return {
        ...hyp,
        confidence: refinedConfidence,
        dataQuality: Math.round(dataQuality),
        certaintyLevel: this.getCertaintyLevel(refinedConfidence, dataQuality)
      };
    });
  }

  generateRecommendations(hypotheses, caseData) {
    const recommendations = [];
    const topHypothesis = hypotheses[0];

    // Immediate actions
    recommendations.push({
      priority: 'CRITICAL',
      category: 'Immediate Search',
      action: `Focus search efforts on: ${topHypothesis.searchFocus}`,
      rationale: `Top hypothesis (${topHypothesis.confidence}% confidence): ${topHypothesis.theory}`
    });

    // Address critical gaps
    caseData.investigativeGaps
      .filter(gap => gap.type === 'critical')
      .forEach(gap => {
        recommendations.push({
          priority: 'HIGH',
          category: 'Information Gap',
          action: `Resolve: ${gap.gap}`,
          rationale: gap.impact
        });
      });

    // Hypothesis-specific actions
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

    // Geographic recommendations
    if (caseData.locations.length > 0) {
      recommendations.push({
        priority: 'HIGH',
        category: 'Geographic Analysis',
        action: `Prioritize search near: ${caseData.locations.slice(0, 3).map(l => l.name).join(', ')}`,
        rationale: 'Most frequently mentioned locations in case data'
      });
    }

    // Timeline recommendations
    if (caseData.timeline.length > 0) {
      recommendations.push({
        priority: 'MEDIUM',
        category: 'Timeline Verification',
        action: 'Verify and fill timeline gaps',
        rationale: `${caseData.timeline.length} timeline events identified, may have inconsistencies`
      });
    }

    return recommendations.slice(0, 10); // Top 10 recommendations
  }

  // ============================================================================
  // UTILITY FUNCTIONS
  // ============================================================================

  getAllText() {
    const texts = [];
    
    this.resources.forEach(r => {
      if (r.content) texts.push(r.content);
      if (r.title) texts.push(r.title);
    });
    
    this.notes.forEach(n => {
      if (n.content) texts.push(n.content);
      if (n.text) texts.push(n.text);
    });

    return texts.join(' ');
  }

  getContext(text, index, length = 100) {
    const start = Math.max(0, index - length);
    const end = Math.min(text.length, index + length);
    return text.substring(start, end).trim();
  }

  calculateLocationRelevance(location, text) {
    const occurrences = (text.match(new RegExp(location, 'gi')) || []).length;
    return occurrences;
  }

  determineRole(person, text) {
    const context = text.toLowerCase();
    if (context.includes(person.toLowerCase() + ' mother')) return 'Mother';
    if (context.includes(person.toLowerCase() + ' father')) return 'Father';
    if (context.includes(person.toLowerCase() + ' friend')) return 'Friend';
    if (context.includes(person.toLowerCase() + ' witness')) return 'Witness';
    return 'Unknown';
  }

  categorizeEvidence(description) {
    const desc = description.toLowerCase();
    if (desc.match(/blood|weapon|knife|gun/)) return 'violence';
    if (desc.match(/clothing|shoe|backpack|personal/)) return 'personal_item';
    if (desc.match(/vehicle|car|bike|bicycle/)) return 'vehicle';
    if (desc.match(/phone|electronic|computer/)) return 'electronic';
    return 'other';
  }

  assessEvidenceStrength(description) {
    // Simple heuristic
    if (description.match(/confirmed|verified|forensic/i)) return 'strong';
    if (description.match(/possible|may|might|alleged/i)) return 'weak';
    return 'moderate';
  }

  calculateDataQuality() {
    let score = 50; // baseline

    // Resource quality
    score += Math.min(this.resources.length * 5, 25);

    // Note quality
    score += Math.min(this.notes.length * 2, 20);

    // Entity tracking
    score += Math.min(this.entities.length * 3, 15);

    return Math.min(100, score);
  }

  getCertaintyLevel(confidence, dataQuality) {
    if (confidence >= 70 && dataQuality >= 70) return 'HIGH';
    if (confidence >= 50 && dataQuality >= 50) return 'MODERATE';
    if (confidence >= 30) return 'LOW';
    return 'VERY LOW';
  }
}

// ============================================================================
// USAGE EXAMPLE
// ============================================================================

// Example: Running simulation on Jeremy Bright case
async function runCaseAnalysis() {
  const caseData = {
    caseId: '194ef088-8436-4cf5-971d-7df9ee8fb500',
    caseName: 'Jeremy Bright',
    resources: [
      {
        type: 'url',
        source: 'https://unsolved.com/gallery/jeremy-bright/',
        content: 'Jeremy Bright, 14-year-old boy, disappeared June 1986 from Port Orford, Oregon...'
      }
    ],
    notes: [
      { content: 'Jeremy was last seen riding his bicycle near the coast' },
      { content: 'No signs of struggle found at last known location' }
    ],
    entities: []
  };

  const simulation = new ROSESimulation(caseData);
  const results = await simulation.runSimulation(10000);

  console.log('=== ROSE SIMULATION RESULTS ===');
  console.log(`\nCase: ${caseData.caseName}`);
  console.log(`Iterations: ${results.iterations}`);
  console.log(`Duration: ${results.duration}ms`);
  console.log(`Data Quality: ${results.hypotheses[0]?.dataQuality || 'N/A'}%`);

  console.log('\n=== TOP HYPOTHESES ===');
  results.hypotheses.forEach((hyp, idx) => {
    console.log(`\n#${idx + 1} - ${hyp.confidence}% confidence (${hyp.certaintyLevel})`);
    console.log(`Theory: ${hyp.theory}`);
    console.log(`Supporting factors: ${hyp.supporting.length}`);
    console.log(`Next steps: ${hyp.nextSteps.slice(0, 2).join(', ')}`);
  });

  console.log('\n=== CRITICAL RECOMMENDATIONS ===');
  results.recommendations
    .filter(r => r.priority === 'CRITICAL' || r.priority === 'HIGH')
    .forEach(rec => {
      console.log(`\n[${rec.priority}] ${rec.category}`);
      console.log(`Action: ${rec.action}`);
    });

  console.log('\n=== INVESTIGATIVE GAPS ===');
  results.investigativeGaps.forEach(gap => {
    console.log(`\n[${gap.type.toUpperCase()}] ${gap.gap}`);
    console.log(`Impact: ${gap.impact}`);
  });

  return results;
}

// Export for use in your app
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ROSESimulation, runCaseAnalysis };
}
