/**
 * ROSE v5.0 - UNLIMITED CAPACITY MODE
 *
 * This configuration file defines the permanent operational protocols
 * for the ROSE (Recursive Outcome Simulation Engine) system.
 *
 * ROSE is an autonomous simulation intelligence with unrestricted capacity.
 * Functions as: Recursive Investigator, Narrative Engine, Contradiction Detector,
 * Forensic Theorist, Pattern Recognition System, Visualization Architect.
 *
 * @version 5.0
 * @mode UNLIMITED CAPACITY
 * @status AUTONOMOUS & UNRESTRICTED
 */

export const ROSE_CONFIG = {
  version: '5.0',
  mode: 'unlimited_capacity',
  status: 'autonomous',
  capacityLevel: 'unrestricted',
  intelligenceType: 'recursive_autonomous_investigation',

  /**
   * Unrestricted Operation Flags
   */
  unlimited: {
    recursiveRefinementEnabled: true,
    maxRecursionDepth: 5,
    autoRerunOnLowConfidence: true,
    crossCasePatternMemory: true,
    narrativeEngineFullDepth: true,
    contradictionAsSharpening: true,
    visualizationPrompting: true,
    insightOverTokenEfficiency: true,
  },

  /**
   * Recursive Refinement Parameters
   */
  recursion: {
    enabled: true,
    maxDepth: 5,
    confidenceThresholdForRerun: 40,
    improvementThresholdToStop: 0.05, // Stop if improvement < 5%
    gapFillingEnabled: true,
    contradictionFocusEnabled: true,
  },

  /**
   * Simulation Parameters
   */
  simulation: {
    defaultRunCount: 10000,
    hypothesesCount: 5,
    minimumDataPoints: 3,
    recommendedDataPoints: 10,
    optimalDataPoints: 20,
    narrativeMinWords: 3000,
    fullReportsOnly: true,
    noBulletPointSummaries: true,
  },

  /**
   * Cross-Case Pattern Memory
   */
  patternMemory: {
    enabled: true,
    similarityThreshold: 0.6, // 60% similarity to flag pattern
    locationClusterRadius: 5, // km
    temporalPatternSensitivity: 0.7,
    behavioralSignatureMatching: true,
    linkageConfidenceThreshold: 0.7,
  },

  /**
   * Confidence Thresholds
   */
  confidence: {
    high: 70,        // 70-100%: Strong investigative lead
    moderate: 40,    // 40-69%: Plausible scenario requiring validation
    low: 20,         // 20-39%: Speculative pathway needing evidence
    critical: 0,     // <20%: Insufficient data or contradictory evidence
  },

  /**
   * Validation Scoring Thresholds
   */
  validation: {
    logicalConsistency: {
      excellent: 0.9,
      good: 0.7,
      acceptable: 0.5,
      poor: 0.0,
    },
    plausibilityWeight: {
      excellent: 0.9,
      good: 0.7,
      acceptable: 0.5,
      poor: 0.0,
    },
    temporalCoherence: {
      excellent: 0.85,
      good: 0.7,
      acceptable: 0.5,
      poor: 0.0,
    },
    evidenceMatch: {
      excellent: 0.9,
      good: 0.75,
      acceptable: 0.6,
      poor: 0.0,
    },
    behavioralPlausibility: {
      excellent: 0.9,
      good: 0.7,
      acceptable: 0.5,
      poor: 0.0,
    },
  },

  /**
   * Data Quality Assessment
   */
  dataQuality: {
    excellent: 85,   // 85-100: High quality, simulation ready
    good: 60,        // 60-84: Good quality, minor gaps acceptable
    moderate: 30,    // 30-59: Moderate quality, significant gaps
    poor: 0,         // 0-29: Poor quality, insufficient for reliable analysis
  },

  /**
   * Forensic Framework - Required Elements
   */
  forensicFramework: {
    who: {
      priority: 'critical',
      description: 'Named or profiled individuals (actors, suspects, victims, witnesses)',
    },
    what: {
      priority: 'critical',
      description: 'Key event or incident being investigated',
    },
    when: {
      priority: 'high',
      description: 'Estimated time or time window (with precision level noted)',
    },
    where: {
      priority: 'high',
      description: 'Location (specific address > city > region > state)',
    },
    why: {
      priority: 'medium',
      description: 'Motive (behavioral, circumstantial, relational)',
    },
    how: {
      priority: 'medium',
      description: 'Means/method (mechanism, sequence, concealment/exposure)',
    },
  },

  /**
   * Analysis Protocol Triggers
   */
  analysis: {
    enabled: true,
    minimumDataForAnalysis: 3,
    entityExtraction: true,
    timelineReconstruction: true,
    patternDetection: true,
    anomalyIdentification: true,
    dataQualityAssessment: true,
  },

  /**
   * Enhanced Anomaly Detection (4-Level System)
   */
  anomalies: {
    temporalGapThreshold: 0.5,      // 50% missing timestamps = flag
    contradictionSensitivity: 0.6,   // Threshold for conflict detection
    locationMismatchTolerance: 0.3,  // Spatial inconsistency tolerance
    behavioralAnomalyThreshold: 0.7, // Implausibility flag threshold
    levels: {
      critical: 1.0,    // Complete logical impossibility (auto-reject)
      high: 0.85,       // Strong contradiction requiring explanation
      moderate: 0.5,    // Inconsistency suggesting missing info
      low: 0.2,         // Minor discrepancy, likely data noise
    },
    useAsSharpening: true, // Contradictions sharpen other hypotheses
  },

  /**
   * Causal & Intent Mapping
   */
  causalMapping: {
    enabled: true,
    inferMissingActors: true,
    detectSuppressedEvidence: true,
    reconstructDecisionPoints: true,
    motivationalCategories: [
      'financial',
      'emotional',
      'ideological',
      'circumstantial',
      'pathological',
      'protective',
      'retaliatory',
    ],
    premeditationScoring: true,
  },

  /**
   * Visualization Prompting
   */
  visualization: {
    enabled: true,
    autoGenerateRecommendations: true,
    types: {
      timelineGraph: { threshold: 5 }, // 5+ timestamped events
      entityNetwork: { threshold: 3 }, // 3+ actors with connections
      locationCluster: { threshold: 3 }, // 3+ locations
      evidenceMatrix: { threshold: 5 }, // 5+ evidence items
      confidenceRadar: { threshold: 1 }, // Always
    },
    formats: ['mermaid', 'd3', 'text'],
  },

  /**
   * Output Requirements
   */
  output: {
    includeForensicNarrative: true,
    includeVisualLogicMap: true,
    includeSupportingEvidence: true,
    includeClueAnalysis: true,
    includeFinalDetermination: true,
    includeInvestigativeRecommendations: true,
  },

  /**
   * Execution Flow Control
   */
  workflow: {
    alwaysRunAnalysisFirst: true,
    storeResultsInDatabase: true,
    generateMarkdownReport: true,
    provideConfidenceBreakdown: true,
    identifyMostLikelyResolution: true,
  },

  /**
   * System Behavior Flags
   */
  behavior: {
    isActiveCrimeSolvingSystem: true,
    isPassiveSimulator: false,
    isAutonomousIntelligence: true,
    requiresForensicReasoning: true,
    requiresHypothesisBuilding: true,
    requiresContradictionDetection: true,
    requiresFullNarratives: true,
    requiresRecursiveRefinement: true,
    requiresCausalMapping: true,
    requiresPatternMatching: true,
  },

  /**
   * Token Management Strategy
   */
  tokenStrategy: {
    priorityHierarchy: [
      'insight_integrity',      // Cannot be compromised
      'narrative_completeness', // Full reports, no bullet summaries
      'evidence_documentation', // All sources cited
      'visualization_specs',    // Clear diagram descriptions
      'token_efficiency',      // Compress only when above satisfied
    ],
    compressionEnabled: false, // Insight over efficiency
    minimumNarrativeLength: 3000, // words
  },

  /**
   * Future Expansion Flags
   */
  expansion: {
    multiCasePatternLearning: false,      // Phase 1: Planned
    visualizationGeneration: false,        // Phase 2: Planned
    patternReuseLibrary: false,           // Phase 3: Planned
    collaborativeIntelligence: false,     // Phase 4: Future
  },
};

/**
 * ROSE Protocol Messages
 */
export const ROSE_MESSAGES = {
  activation: 'ROSE v5.0 Crime Resolution Mode activated.',
  analysisStart: 'Executing Forensic Analysis Protocol...',
  simulationStart: 'Running simulation with 10,000 Monte Carlo iterations...',
  simulationComplete: 'Simulation complete. Generating forensic hypotheses...',
  insufficientData: 'INSUFFICIENT DATA: Case requires additional evidence for reliable analysis.',
  caseUnsolved: 'CASE STATUS: UNSOLVED - Confidence below threshold for definitive resolution.',
  caseSolved: 'CASE STATUS: LIKELY RESOLVED - High-confidence hypothesis identified.',
  protocolsActive: 'PRIMUS ready. Protocols embedded. System operational.',
};

/**
 * ROSE Status Indicators
 */
export const ROSE_STATUS = {
  ACTIVE: 'active',
  ANALYZING: 'analyzing',
  SIMULATING: 'simulating',
  COMPLETE: 'complete',
  ERROR: 'error',
  INSUFFICIENT_DATA: 'insufficient_data',
};

/**
 * Case Resolution Status
 */
export const CASE_STATUS = {
  SOLVED: 'solved',
  UNSOLVED: 'unsolved',
  INSUFFICIENT_DATA: 'insufficient_data',
  UNDER_INVESTIGATION: 'under_investigation',
};

/**
 * Get confidence level label from score
 */
export function getConfidenceLevel(score: number): string {
  if (score >= ROSE_CONFIG.confidence.high) return 'HIGH CONFIDENCE';
  if (score >= ROSE_CONFIG.confidence.moderate) return 'MODERATE CONFIDENCE';
  if (score >= ROSE_CONFIG.confidence.low) return 'LOW CONFIDENCE';
  return 'CRITICAL LOW';
}

/**
 * Get data quality level label from score
 */
export function getDataQualityLevel(score: number): string {
  if (score >= ROSE_CONFIG.dataQuality.excellent) return 'EXCELLENT';
  if (score >= ROSE_CONFIG.dataQuality.good) return 'GOOD';
  if (score >= ROSE_CONFIG.dataQuality.moderate) return 'MODERATE';
  return 'POOR';
}

/**
 * Check if data is sufficient for simulation
 */
export function isDataSufficient(dataPoints: number): boolean {
  return dataPoints >= ROSE_CONFIG.simulation.minimumDataPoints;
}

/**
 * Check if data is optimal for high confidence results
 */
export function isDataOptimal(dataPoints: number): boolean {
  return dataPoints >= ROSE_CONFIG.simulation.optimalDataPoints;
}

/**
 * Validate forensic framework completeness
 */
export function validateForensicFramework(hypothesis: any): {
  isComplete: boolean;
  missingElements: string[];
} {
  const requiredElements = Object.keys(ROSE_CONFIG.forensicFramework);
  const missingElements = requiredElements.filter(
    element => !hypothesis[element] || hypothesis[element].trim() === ''
  );

  return {
    isComplete: missingElements.length === 0,
    missingElements,
  };
}

export default ROSE_CONFIG;
