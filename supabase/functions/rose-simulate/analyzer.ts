export interface CaseData {
  victim: VictimInfo;
  timeline: TimelineEntry[];
  locations: LocationInfo[];
  witnesses: WitnessInfo[];
  evidence: EvidenceInfo[];
  gaps: InformationGap[];
  patterns: PatternAnalysis;
}

export interface VictimInfo {
  name: string;
  age?: number;
  lastSeen?: string;
  description?: string;
  circumstances?: string;
}

export interface TimelineEntry {
  date: string;
  time?: string;
  event: string;
  source: string;
  confidence: number;
}

export interface LocationInfo {
  name: string;
  type: string;
  significance: string;
  coordinates?: { lat: number; lng: number };
}

export interface WitnessInfo {
  name: string;
  relationship: string;
  statement: string;
  interviewed: boolean;
}

export interface EvidenceInfo {
  type: string;
  description: string;
  location: string;
  significance: string;
}

export interface InformationGap {
  category: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
}

export interface PatternAnalysis {
  temporal: string[];
  geographic: string[];
  behavioral: string[];
  social: string[];
}

export interface Hypothesis {
  theory: string;
  confidence: number;
  supporting: string[];
  contradicting: string[];
  geographicFocus: string[];
  nextSteps: string[];
  searchAreas: string[];
}

export function extractCaseData(
  caseInfo: any,
  resources: any[],
  notes: any[],
  people: any[],
  locations: any[],
  vehicles: any[],
  evidence: any[],
  communications: any[],
  financialRecords: any[]
): CaseData {
  const allText = extractAllText(resources, notes);

  return {
    victim: extractVictimInfo(caseInfo, allText, people),
    timeline: buildDetailedTimeline(resources, notes, communications, financialRecords),
    locations: extractLocations(allText, locations, evidence),
    witnesses: extractWitnesses(allText, people),
    evidence: extractEvidence(allText, evidence),
    gaps: identifyInformationGaps(caseInfo, resources, notes, people, locations, evidence),
    patterns: analyzePatterns(allText, people, locations, communications, financialRecords)
  };
}

function extractAllText(resources: any[], notes: any[]): string {
  const parts: string[] = [];

  resources.forEach(r => {
    const c = r.content || {};
    if (c.title) parts.push(c.title);
    if (c.description) parts.push(c.description);
    if (c.textContent) parts.push(c.textContent);
    if (c.fullText) parts.push(c.fullText);
    if (c.full_text) parts.push(c.full_text);
  });

  notes.forEach(n => {
    if (n.content) parts.push(n.content);
  });

  return parts.join('\n');
}

function extractVictimInfo(caseInfo: any, text: string, people: any[]): VictimInfo {
  const victim = people.find(p => p.role === 'victim');

  const ageMatch = text.match(/(\d{1,2})[\s-]year[s]?[\s-]old/i) ||
                   text.match(/age[:\s]+(\d{1,2})/i);

  const lastSeenMatch = text.match(/last seen[:\s]+([^.]+)/i) ||
                        text.match(/missing since[:\s]+([^.]+)/i);

  const circumstancesMatch = text.match(/circumstances[:\s]+([^.]+)/i);

  return {
    name: victim ? `${victim.first_name} ${victim.last_name || ''}`.trim() : caseInfo.title || 'Unknown',
    age: victim?.age || (ageMatch ? parseInt(ageMatch[1]) : undefined),
    lastSeen: victim?.last_seen_date || (lastSeenMatch ? lastSeenMatch[1].trim() : undefined),
    description: victim?.notes || '',
    circumstances: circumstancesMatch ? circumstancesMatch[1].trim() : caseInfo.description || ''
  };
}

function buildDetailedTimeline(
  resources: any[],
  notes: any[],
  communications: any[],
  financialRecords: any[]
): TimelineEntry[] {
  const timeline: TimelineEntry[] = [];

  const datePattern = /(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[,\s]+\d{1,2}[,\s]+\d{4}|\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{2}-\d{2}/gi;

  resources.forEach(r => {
    const content = JSON.stringify(r.content || {});
    const dates = content.match(datePattern);
    if (dates) {
      dates.forEach(date => {
        const context = extractContextAround(content, date, 100);
        timeline.push({
          date: standardizeDate(date),
          event: context,
          source: r.type || 'resource',
          confidence: 70
        });
      });
    }
  });

  notes.forEach(n => {
    const dates = n.content?.match(datePattern);
    if (dates) {
      dates.forEach(date => {
        const context = extractContextAround(n.content, date, 100);
        timeline.push({
          date: standardizeDate(date),
          event: context,
          source: 'investigative_note',
          confidence: 85
        });
      });
    }
  });

  communications.forEach(c => {
    if (c.comm_date) {
      timeline.push({
        date: c.comm_date,
        time: c.comm_time || undefined,
        event: `${c.comm_type} communication between parties`,
        source: 'communication_record',
        confidence: 95
      });
    }
  });

  financialRecords.forEach(f => {
    if (f.transaction_date) {
      timeline.push({
        date: f.transaction_date,
        event: `Financial transaction: ${f.record_type} $${f.amount}`,
        source: 'financial_record',
        confidence: 95
      });
    }
  });

  return timeline.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 20);
}

function extractContextAround(text: string, keyword: string, chars: number): string {
  const index = text.indexOf(keyword);
  if (index === -1) return keyword;

  const start = Math.max(0, index - chars);
  const end = Math.min(text.length, index + keyword.length + chars);

  return text.substring(start, end).replace(/\s+/g, ' ').trim();
}

function standardizeDate(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    return date.toISOString().split('T')[0];
  } catch {
    return dateStr;
  }
}

function extractLocations(text: string, locations: any[], evidence: any[]): LocationInfo[] {
  const extracted: LocationInfo[] = [];

  locations.forEach(loc => {
    extracted.push({
      name: loc.name,
      type: loc.location_type || 'unknown',
      significance: loc.significance || 'Referenced in case',
      coordinates: loc.latitude && loc.longitude ? { lat: loc.latitude, lng: loc.longitude } : undefined
    });
  });

  evidence.forEach(e => {
    if (e.collected_location?.name) {
      extracted.push({
        name: e.collected_location.name,
        type: 'evidence_collection',
        significance: `Evidence collected: ${e.description}`,
        coordinates: undefined
      });
    }
  });

  const locationPattern = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*?(?:\s+(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Boulevard|Blvd|Highway|Hwy|Lane|Ln|Park|School|Hospital|Station|County|City|State)))\b/g;
  const matches = text.match(locationPattern);

  if (matches) {
    matches.slice(0, 5).forEach(loc => {
      if (!extracted.some(e => e.name === loc)) {
        extracted.push({
          name: loc,
          type: 'mentioned',
          significance: 'Referenced in case materials',
          coordinates: undefined
        });
      }
    });
  }

  return extracted.slice(0, 15);
}

function extractWitnesses(text: string, people: any[]): WitnessInfo[] {
  const witnesses: WitnessInfo[] = [];

  people.forEach(p => {
    if (p.role === 'witness' || p.role === 'family' || p.role === 'associate') {
      witnesses.push({
        name: `${p.first_name} ${p.last_name || ''}`.trim(),
        relationship: p.role,
        statement: p.notes || 'No statement recorded',
        interviewed: !!p.notes
      });
    }
  });

  return witnesses;
}

function extractEvidence(text: string, evidence: any[]): EvidenceInfo[] {
  const items: EvidenceInfo[] = [];

  evidence.forEach(e => {
    items.push({
      type: e.evidence_type,
      description: e.description,
      location: e.collected_location?.name || 'Unknown location',
      significance: e.lab_results || 'Analysis pending'
    });
  });

  const evidenceKeywords = ['found', 'discovered', 'recovered', 'located', 'evidence', 'item', 'belongings'];
  evidenceKeywords.forEach(keyword => {
    const regex = new RegExp(`(${keyword}[^.]{0,100})`,'gi');
    const matches = text.match(regex);
    if (matches) {
      matches.slice(0, 3).forEach(match => {
        items.push({
          type: 'mentioned',
          description: match.trim(),
          location: 'See source documents',
          significance: 'Requires verification'
        });
      });
    }
  });

  return items.slice(0, 10);
}

function identifyInformationGaps(
  caseInfo: any,
  resources: any[],
  notes: any[],
  people: any[],
  locations: any[],
  evidence: any[]
): InformationGap[] {
  const gaps: InformationGap[] = [];

  if (people.filter(p => p.role === 'witness').length === 0) {
    gaps.push({
      category: 'Witnesses',
      description: 'No witness statements recorded in system',
      priority: 'high'
    });
  }

  if (locations.length === 0) {
    gaps.push({
      category: 'Locations',
      description: 'No specific locations mapped for investigation',
      priority: 'high'
    });
  }

  if (evidence.length === 0) {
    gaps.push({
      category: 'Physical Evidence',
      description: 'No physical evidence logged in database',
      priority: 'high'
    });
  }

  const victim = people.find(p => p.role === 'victim');
  if (!victim || !victim.last_seen_date) {
    gaps.push({
      category: 'Timeline',
      description: 'Last seen date/time not precisely documented',
      priority: 'high'
    });
  }

  if (notes.length < 3) {
    gaps.push({
      category: 'Investigation Notes',
      description: 'Limited investigative documentation',
      priority: 'medium'
    });
  }

  if (resources.length < 2) {
    gaps.push({
      category: 'Source Materials',
      description: 'Few external resources attached to case',
      priority: 'medium'
    });
  }

  return gaps;
}

function analyzePatterns(
  text: string,
  people: any[],
  locations: any[],
  communications: any[],
  financialRecords: any[]
): PatternAnalysis {
  const temporal: string[] = [];
  const geographic: string[] = [];
  const behavioral: string[] = [];
  const social: string[] = [];

  if (communications.length > 0) {
    const dates = communications.map(c => c.comm_date).filter(d => d);
    if (dates.length > 1) {
      temporal.push(`${communications.length} communication events logged`);
    }
  }

  if (locations.length > 2) {
    geographic.push(`${locations.length} distinct locations identified in investigation`);
  }

  if (people.length > 3) {
    social.push(`${people.length} individuals connected to case`);
    const roles = [...new Set(people.map(p => p.role))];
    social.push(`Roles include: ${roles.join(', ')}`);
  }

  if (financialRecords.length > 0) {
    const total = financialRecords.reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);
    behavioral.push(`${financialRecords.length} financial transactions totaling $${total.toFixed(2)}`);
  }

  const mentionedOften = countFrequentTerms(text);
  if (mentionedOften.length > 0) {
    behavioral.push(`Frequent terms: ${mentionedOften.slice(0, 3).join(', ')}`);
  }

  return { temporal, geographic, behavioral, social };
}

function countFrequentTerms(text: string): string[] {
  const words = text.toLowerCase().match(/\b\w{4,}\b/g) || [];
  const freq: Record<string, number> = {};

  const stopwords = new Set(['that', 'this', 'with', 'from', 'have', 'been', 'were', 'said', 'will', 'your', 'what', 'when', 'where', 'their', 'there', 'would', 'could', 'about']);

  words.forEach(w => {
    if (!stopwords.has(w)) {
      freq[w] = (freq[w] || 0) + 1;
    }
  });

  return Object.entries(freq)
    .filter(([_, count]) => count > 2)
    .sort((a, b) => b[1] - a[1])
    .map(([word]) => word)
    .slice(0, 5);
}

export function generateHypotheses(caseData: CaseData, allText: string): Hypothesis[] {
  const hypotheses: Hypothesis[] = [];

  hypotheses.push(generateVoluntaryDepartureHypothesis(caseData, allText));
  hypotheses.push(generateAccidentHypothesis(caseData, allText));
  hypotheses.push(generateFoulPlayHypothesis(caseData, allText));
  hypotheses.push(generateDisorientationHypothesis(caseData, allText));

  return hypotheses
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 3);
}

function generateVoluntaryDepartureHypothesis(caseData: CaseData, text: string): Hypothesis {
  const supporting: string[] = [];
  const contradicting: string[] = [];
  let baseConfidence = 30;

  if (caseData.victim.age && caseData.victim.age >= 13 && caseData.victim.age <= 17) {
    supporting.push('Victim age consistent with runaway demographics');
    baseConfidence += 15;
  }

  if (/runaway|ran away|left home|departed/i.test(text)) {
    supporting.push('Source materials mention possible voluntary departure');
    baseConfidence += 20;
  }

  if (caseData.evidence.length === 0 || !caseData.evidence.some(e => e.type.includes('struggle'))) {
    supporting.push('No evidence of struggle or forced departure');
    baseConfidence += 10;
  }

  if (/family\s+conflict|argument|troubled|problems at home/i.test(text)) {
    supporting.push('References to family conflict or home issues');
    baseConfidence += 15;
  }

  if (caseData.victim.age && caseData.victim.age < 10) {
    contradicting.push('Victim too young for independent departure');
    baseConfidence -= 25;
  }

  if (/planned|prepared|packed|ready/i.test(text)) {
    contradicting.push('No mention of planning or preparation');
    baseConfidence -= 10;
  }

  const nextSteps = [
    'Interview friends and schoolmates about victim\'s state of mind',
    'Check bus/train stations for sightings',
    'Review victim\'s social connections and possible destinations',
    'Examine victim\'s room for missing belongings or notes'
  ];

  const searchAreas = [
    'Transportation hubs within 50-mile radius',
    'Known friend/relative locations',
    'Common youth hangout spots',
    'Shopping areas and recreational facilities'
  ];

  return {
    theory: 'Voluntary Departure / Runaway',
    confidence: Math.max(5, Math.min(95, baseConfidence)),
    supporting,
    contradicting,
    geographicFocus: caseData.locations.map(l => l.name).slice(0, 5),
    nextSteps,
    searchAreas
  };
}

function generateAccidentHypothesis(caseData: CaseData, text: string): Hypothesis {
  const supporting: string[] = [];
  const contradicting: string[] = [];
  let baseConfidence = 35;

  if (/water|river|lake|pond|creek|drowning/i.test(text)) {
    supporting.push('Water features mentioned in vicinity');
    baseConfidence += 20;
  }

  if (/woods|forest|trail|hiking|wilderness/i.test(text)) {
    supporting.push('Wooded or wilderness areas near last known location');
    baseConfidence += 15;
  }

  if (caseData.victim.age && caseData.victim.age < 12) {
    supporting.push('Young age increases accident probability');
    baseConfidence += 10;
  }

  if (/weather|storm|cold|snow|rain/i.test(text)) {
    supporting.push('Adverse weather conditions mentioned');
    baseConfidence += 10;
  }

  if (/foul play|suspicious|crime/i.test(text)) {
    contradicting.push('Indicators of possible foul play');
    baseConfidence -= 15;
  }

  const nextSteps = [
    'Conduct grid search of wilderness areas near last known location',
    'Deploy search dogs in wooded terrain',
    'Search water bodies and drainage areas',
    'Review weather conditions on date of disappearance'
  ];

  const searchAreas = [
    'Forested areas within 5-mile radius',
    'Bodies of water and shorelines',
    'Steep terrain or ravines',
    'Areas with difficult access or visibility'
  ];

  return {
    theory: 'Accidental Injury or Disorientation',
    confidence: Math.max(5, Math.min(95, baseConfidence)),
    supporting,
    contradicting,
    geographicFocus: caseData.locations.filter(l => l.type.includes('outdoor') || l.type.includes('wilderness')).map(l => l.name),
    nextSteps,
    searchAreas
  };
}

function generateFoulPlayHypothesis(caseData: CaseData, text: string): Hypothesis {
  const supporting: string[] = [];
  const contradicting: string[] = [];
  let baseConfidence = 25;

  if (/suspicious|unusual|strange|concerning/i.test(text)) {
    supporting.push('Suspicious circumstances noted in case materials');
    baseConfidence += 20;
  }

  if (/abduction|kidnapping|taken|forced/i.test(text)) {
    supporting.push('Mention of possible abduction');
    baseConfidence += 25;
  }

  if (caseData.witnesses.some(w => w.statement.length > 10)) {
    supporting.push('Witness accounts suggest unusual activity');
    baseConfidence += 15;
  }

  if (/vehicle|car|truck|van/i.test(text)) {
    supporting.push('Vehicle mentioned in connection with disappearance');
    baseConfidence += 10;
  }

  if (/walked away|left voluntarily|no signs/i.test(text)) {
    contradicting.push('Indications of voluntary departure');
    baseConfidence -= 15;
  }

  const nextSteps = [
    'Re-interview all witnesses for additional details',
    'Analyze phone records and communications',
    'Review CCTV footage if available',
    'Investigate persons of interest with access to victim',
    'Check for similar cases in geographic area'
  ];

  const searchAreas = [
    'Secluded areas accessible by vehicle',
    'Abandoned buildings or structures',
    'Properties associated with persons of interest',
    'Areas outside typical search radius'
  ];

  return {
    theory: 'Foul Play / Third Party Involvement',
    confidence: Math.max(5, Math.min(95, baseConfidence)),
    supporting,
    contradicting,
    geographicFocus: caseData.locations.map(l => l.name),
    nextSteps,
    searchAreas
  };
}

function generateDisorientationHypothesis(caseData: CaseData, text: string): Hypothesis {
  const supporting: string[] = [];
  const contradicting: string[] = [];
  let baseConfidence = 20;

  if (/medical|medication|condition|health/i.test(text)) {
    supporting.push('Medical condition mentioned');
    baseConfidence += 25;
  }

  if (/confused|disoriented|lost/i.test(text)) {
    supporting.push('Disorientation noted in case materials');
    baseConfidence += 20;
  }

  if (caseData.victim.age && (caseData.victim.age < 6 || caseData.victim.age > 70)) {
    supporting.push('Age factor increases disorientation probability');
    baseConfidence += 15;
  }

  if (/familiar|knew the area|local/i.test(text)) {
    contradicting.push('Victim familiar with area');
    baseConfidence -= 15;
  }

  const nextSteps = [
    'Search areas victim may have wandered to',
    'Check with local hospitals and shelters',
    'Review medical history for relevant conditions',
    'Expand search radius beyond typical patterns'
  ];

  const searchAreas = [
    'Radial search pattern from last known location',
    'Areas offering shelter or concealment',
    'Drainage systems and culverts',
    'Commercial areas where victim may seek help'
  ];

  return {
    theory: 'Medical Event / Disorientation',
    confidence: Math.max(5, Math.min(95, baseConfidence)),
    supporting,
    contradicting,
    geographicFocus: caseData.locations.map(l => l.name),
    nextSteps,
    searchAreas
  };
}

export function calculateEvidenceBasedConfidence(hypothesis: Hypothesis, caseData: CaseData): number {
  let score = hypothesis.confidence;

  score += hypothesis.supporting.length * 5;
  score -= hypothesis.contradicting.length * 8;

  const dataCompleteness = (
    (caseData.evidence.length > 0 ? 15 : 0) +
    (caseData.witnesses.length > 0 ? 15 : 0) +
    (caseData.timeline.length > 2 ? 10 : 0) +
    (caseData.locations.length > 1 ? 10 : 0)
  );

  score = score * (1 + (dataCompleteness / 100));

  return Math.max(5, Math.min(95, Math.round(score)));
}
