/**
 * ROSE Reflection Layer — v5.1
 * -----------------------------
 * Post-simulation logical audit + contradiction analysis
 * Evaluates coherence, plausibility, and entropy balance.
 */

import { ROSE_CONFIG } from './rose.config.ts'

export async function runROSEReflection(simResult: any) {
  const { best_hypothesis, confidence, data_quality } = simResult
  const flags: string[] = []

  // --- 1. Logical Consistency ---
  const logicalScore = evaluateConsistency(best_hypothesis.reasoning || '')
  if (logicalScore < ROSE_CONFIG.validation.logicalConsistency.acceptable) {
    flags.push(`Low logical consistency (${logicalScore.toFixed(2)})`)
  }

  // --- 2. Contradiction Density ---
  const contradictions = detectContradictions(best_hypothesis.reasoning)
  if (contradictions.length > 0) {
    flags.push(`Contradictions found: ${contradictions.length}`)
  }

  // --- 3. Temporal & Behavioral Sanity ---
  const temporal = checkTemporalCoherence(best_hypothesis.timeline_summary || '')
  const behavioral = checkBehavioralPlausibility(best_hypothesis.reasoning || '')
  if (!temporal.ok) flags.push(`Temporal anomaly: ${temporal.issue}`)
  if (!behavioral.ok) flags.push(`Behavioral anomaly: ${behavioral.issue}`)

  // --- 4. Entropy Control ---
  const entropy = measureEntropy(best_hypothesis.reasoning)
  if (entropy > 0.8) flags.push(`High cognitive entropy (${entropy.toFixed(2)})`)
  if (entropy < 0.2) flags.push(`Under-developed narrative (${entropy.toFixed(2)})`)

  // --- 5. Confidence Adjustment ---
  const reflectionMultiplier =
    (logicalScore + temporal.score + behavioral.score) / 3
  const adjustedConfidence = Math.min(confidence * reflectionMultiplier, 100)

  // --- 6. Summary Report ---
  const summary = `
Reflection Report — ROSE v5.1
------------------------------
Logical Consistency: ${logicalScore.toFixed(2)}
Temporal Coherence: ${temporal.score.toFixed(2)}
Behavioral Plausibility: ${behavioral.score.toFixed(2)}
Entropy: ${entropy.toFixed(2)}
Adjusted Confidence: ${adjustedConfidence.toFixed(2)}%
Flags: ${flags.join('; ') || 'None'}
  `.trim()

  return {
    adjusted_confidence: adjustedConfidence,
    flags,
    entropy,
    summary,
  }
}

// --- Helper Functions ---

function evaluateConsistency(text: string): number {
  const contradictions = (text.match(/\bnot\b|\bbut\b|\bhowever\b/gi) || []).length
  const clauses = Math.max(text.split(/[.!?]/).length, 1)
  const ratio = contradictions / clauses
  return 1 - Math.min(ratio, 1)
}

function detectContradictions(text: string): string[] {
  const patterns = [
    /did not|never/i,
    /yet later/i,
    /contradicts/i,
    /inconsistent/i,
  ]
  return patterns.filter(p => p.test(text)).map(p => p.toString())
}

function checkTemporalCoherence(text: string) {
  if (!text) return { ok: true, score: 0.8, issue: '' }
  const chronologicalHints = (text.match(/\bthen\b|\bafter\b|\bbefore\b/gi) || []).length
  if (chronologicalHints < 2)
    return { ok: false, score: 0.5, issue: 'Weak chronological flow' }
  return { ok: true, score: 0.9, issue: '' }
}

function checkBehavioralPlausibility(text: string) {
  if (!text) return { ok: true, score: 0.8, issue: '' }
  const irrationalWords = /impossible|nonsense|unbelievable|irrational|insane/i.test(text)
  return irrationalWords
    ? { ok: false, score: 0.4, issue: 'Behaviorally implausible scenario' }
    : { ok: true, score: 0.9, issue: '' }
}

function measureEntropy(text: string): number {
  if (!text) return 0.5
  const tokens = text.split(/\s+/)
  const freq: Record<string, number> = {}
  for (const t of tokens) freq[t] = (freq[t] || 0) + 1
  const total = tokens.length
  let entropy = 0
  for (const count of Object.values(freq)) {
    const p = count / total
    entropy -= p * Math.log2(p)
  }
  return Math.min(entropy / 8, 1) // normalized 0–1
}
