/**
 * Figma Connector for ROSE v5.0  —  Visual Reasoning Bridge
 * ---------------------------------------------------------
 * Pushes simulation data from PRIMUS/ROSE to Figma,
 * builds visual graphs (actors, events, evidence),
 * and returns layout geometry for feedback into ROSE recursion.
 *
 * Required:
 *   - VITE_FIGMA_PERSONAL_TOKEN   // Figma REST API token
 *   - VITE_FIGMA_FILE_ID          // ID of template file or project
 */

import axios from "axios"

const FIGMA_BASE = "https://api.figma.com/v1"

export async function sendCaseToFigma(simResult) {
  const token = import.meta.env.VITE_FIGMA_PERSONAL_TOKEN
  const fileId = import.meta.env.VITE_FIGMA_FILE_ID

  if (!token || !fileId) throw new Error("Missing Figma credentials in .env")

  // 1️⃣  Convert ROSE data → Figma nodes
  const { actors, events, relationships } = simResult
  const nodes = actors.map((a, i) => ({
    name: a.name,
    type: "ELLIPSE",
    position: { x: i * 240, y: 100 },
    radius: 40,
    fill: { r: 0.3, g: 0.6, b: 1.0 },
    stroke: { r: 0.1, g: 0.2, b: 0.4 },
    text: a.name
  }))

  const edges = relationships.map(r => ({
    type: "LINE",
    points: [
      { x: actors.find(a => a.id === r.from)?.x ?? 0,
        y: actors.find(a => a.id === r.from)?.y ?? 0 },
      { x: actors.find(a => a.id === r.to)?.x ?? 200,
        y: actors.find(a => a.id === r.to)?.y ?? 200 }
    ],
    label: r.label
  }))

  const payload = { nodes, edges, metadata: { case_id: simResult.case_id } }

  // 2️⃣  POST nodes to Figma plugin endpoint
  const res = await axios.post(
    `${FIGMA_BASE}/files/${fileId}/comments`,
    {
      message: JSON.stringify({
        action: "createCaseMap",
        data: payload
      })
    },
    { headers: { "X-FIGMA-TOKEN": token } }
  )

  return res.data
}

/**
 * Pulls geometry (node coordinates) from Figma
 * so ROSE can use spatial layout as reasoning signal.
 */
export async function getCaseLayoutFromFigma() {
  const token = import.meta.env.VITE_FIGMA_PERSONAL_TOKEN
  const fileId = import.meta.env.VITE_FIGMA_FILE_ID

  const res = await axios.get(`${FIGMA_BASE}/files/${fileId}/nodes`, {
    headers: { "X-FIGMA-TOKEN": token }
  })

  const geometry = {}
  Object.entries(res.data.nodes).forEach(([id, node]) => {
    geometry[id] = {
      x: node.document.absoluteBoundingBox?.x,
      y: node.document.absoluteBoundingBox?.y
    }
  })
  return geometry
}
