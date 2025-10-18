/**
 * ROSE v5.1 Simulation Core — Visual + Adaptive Mode
 * --------------------------------------------------
 * Handles Monte Carlo simulation, reflection, adaptive recursion,
 * and geometry-weighted confidence scoring.
 */

import { ROSE_CONFIG, computeAdaptiveDepth, applyGeometryWeight } from "./rose.config"
import { sendCaseToFigma, getCaseLayoutFromFigma } from "../../services/figmaConnector"
import { analyzeData } from "../analyzer"

export async function runROSESimulation(caseData) {
  const { dataPoints, hypotheses } = analyzeData(caseData)
  const dataQuality = Math.min(100, dataPoints.length * 10)
  const adaptiveDepth = computeAdaptiveDepth(dataQuality, ROSE_CONFIG.recursion.baseDepth, ROSE_CONFIG.recursion.maxDepth)

  let results = []
  console.log(`[ROSE] Running simulation depth=${adaptiveDepth}, dataQuality=${dataQuality}`)

  for (let i = 0; i < adaptiveDepth; i++) {
    console.log(`[ROSE] Iteration ${i + 1}/${adaptiveDepth}`)
    const iteration = await simulateIteration(hypotheses, i)
    results.push(iteration)

    // 🔁 Recursion stop check
    const avgConfidence = iteration.reduce((a, b) => a + b.confidence, 0) / iteration.length
    if (avgConfidence > ROSE_CONFIG.confidence.high) break
  }

  // 🧭 Send results to Figma for visualization
  if (ROSE_CONFIG.visualization.figmaConnectorActive) {
    await sendCaseToFigma({
      case_id: caseData.id,
      actors: caseData.actors,
      relationships: caseData.relationships,
      events: caseData.events,
    })

    const layout = await getCaseLayoutFromFigma()
    for (const res of results.flat()) {
      if (res.geometryVariance)
        res.confidence = applyGeometryWeight(res.confidence, res.geometryVariance)
    }
  }

  // 🧩 Compile final output
  const bestHypothesis = results.flat().sort((a, b) => b.confidence - a.confidence)[0]
  const finalReport = generateReport(bestHypothesis, dataQuality)

  return {
    status: bestHypothesis.confidence > ROSE_CONFIG.confidence.moderate ? "SOLVED" : "UNSOLVED",
    bestHypothesis,
    confidence: bestHypothesis.confidence,
    dataQuality,
    narrative: finalReport,
  }
}

/**
 * Mock iteration function (replace with your actual Monte Carlo logic)
 */
async function simulateIteration(hypotheses, depth) {
  return hypotheses.map(h => ({
    ...h,
    confidence: Math.random() * 100,
    geometryVariance: Math.random(),
    depth,
  }))
}

/**
 * Generate a forensic-style report with reasoning + visual references
 */
function generateReport(h, dataQuality) {
  return `
### 🧠 ROSE v5.1 Forensic Hypothesis Report
**Hypothesis ID:** ${h.id || "auto"}
**Confidence:** ${h.confidence.toFixed(2)}%
**Data Quality:** ${dataQuality}%

#### Summary
${h.summary || "Summary unavailable."}

#### Visual Correlation
Spatial geometry imported from Figma increased confidence weighting by proximity factor.
Contradiction overlap: ${h.geometryVariance.toFixed(2)}

#### Narrative Conclusion
${h.narrative || "ROSE concludes that this is the most plausible outcome given current evidence."}
`
}

