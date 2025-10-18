/**
 * ROSE v5.1 - UNLIMITED CAPACITY + VISUAL REASONING MODE
 * ------------------------------------------------------
 * Enhanced recursive simulation and forensic intelligence core.
 * Integrates Figma visual feedback, adaptive recursion, and
 * cross-case pattern intelligence.
 */

export const ROSE_CONFIG = {
  version: '5.1',
  mode: 'unlimited_capacity',
  status: 'autonomous',
  intelligenceType: 'recursive_visual_forensics',

  unlimited: {
    recursiveRefinementEnabled: true,
    adaptiveRecursion: true,             // 🆕 auto-tunes recursion depth
    crossCasePatternMemory: true,
    visualFeedbackEnabled: true,         // 🆕 geometry import from Figma
    narrativeEngineFullDepth: true,
    contradictionAsSharpening: true,
    insightOverTokenEfficiency: true,
    entropyBalancing: true,              // 🆕 cognitive entropy limiter
  },

  recursion: {
    enabled: true,
    baseDepth: 3,
    maxDepth: 8,                         // adaptive up to 8 rounds
    confidenceThresholdForRerun: 45,
    improvementThresholdToStop: 0.03,
    geometryWeightFactor: 0.2,           // 🆕 visual geometry confidence multiplier
    adaptiveScaling: true,               // raise or lower depth based on data quality
  },

  simulation: {
    defaultRunCount: 10000,
    hypothesesCount: 7,                  // more concurrent hypotheses
    narrativeMinWords: 3500,
    entropyPenaltyThreshold: 0.1,        // stop if entropy stable
    usePatternFeedback: true,
  },

  patternMemory: {
    enabled: true,
    similarityThreshold: 0.55,
    linkageConfidenceThreshold: 0.65,
    enableCrossCaseIndex: true,          // 🆕 pattern index table
  },

  visualization: {
    enabled: true,
    figmaConnectorActive: true,          // 🆕 hook for figmaConnector.ts
    autoImportLayoutGeometry: true,
    useSpatialReasoning: true,
    geometryInfluence: {
      clusterDensityBoost: 0.15,
      contradictionOverlapPenalty: 0.25,
    },
    recommendFigmaDiagram: true,
  },

  analysis: {
    entityExtraction: true,
    timelineReconstruction: true,
    patternDetection: true,
    contradictionMapping: true,
    geometryEntropyMapping: true,        // 🆕 from figma geometry variance
  },

  narrative: {
    persuasiveMode: true,                // 🆕 bias for coherent conclusions
    clarityOverComplexity: true,
    empathyFilter: true,                 // language softened for emotional readability
    includeVisualReferences: true,       // mention diagrams in narrative
  },

  entropyControl: {
    enabled: true,
    targetEntropyRange: [0.25, 0.55],
    correctiveAction: 'reduceRecursionDepth',
  },

  output: {
    includeVisualLogicMap: true,
    includeSpatialSummary: true,
    includeConfidenceBreakdown: true,
    includeCrossCaseIndex: true,
    includeNarrativeConclusion: true,
  },

  behavior: {
    isActiveCrimeSolvingSystem: true,
    isAutonomousIntelligence: true,
    requiresVisualReasoning: true,       // 🆕 must use geometry feedback
    requiresRecursiveRefinement: true,
    requiresFullNarratives: true,
  },
}

/**
 * Dynamic Utility Functions
 */
export function computeAdaptiveDepth(dataQuality: number, baseDepth: number, maxDepth: number): number {
  if (dataQuality > 80) return Math.min(maxDepth, baseDepth + 3)
  if (dataQuality > 60) return Math.min(maxDepth, baseDepth + 2)
  if (dataQuality > 40) return baseDepth + 1
  return baseDepth
}

export function applyGeometryWeight(baseConfidence: number, geometryVariance: number): number {
  // Lower variance (tight clusters) → boost confidence
  const stability = 1 - Math.min(geometryVariance, 1)
  return baseConfidence * (1 + ROSE_CONFIG.recursion.geometryWeightFactor * stability)
}
