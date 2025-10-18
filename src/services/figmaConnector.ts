import axios from "axios"

const FIGMA_BASE = "https://api.figma.com/v1"

type RGB = { r: number, g: number, b: number }
type Vec2 = { x: number, y: number }

interface Actor {
  id: string
  name: string
  x?: number
  y?: number
}

interface Relationship {
  from: string
  to: string
}

interface SimResult {
  actors: Actor[]
  events?: any[]  // unused
  relationships: Relationship[]
}

interface FigmaNode {
  name: string
  type: string
  position: Vec2
  radius: number
  fill: RGB
  stroke: RGB
  text: string
}

interface FigmaEdge {
  type: string
  points: Vec2[]
}

export async function sendCaseToFigma(simResult: SimResult) {
  const token = import.meta.env.VITE_FIGMA_PERSONAL_TOKEN
  const fileId = import.meta.env.VITE_FIGMA_FILE_ID

  if (!token || !fileId) throw new Error("Missing Figma credentials in .env")

  const { actors, relationships } = simResult

  const nodes: FigmaNode[] = actors.map((a: Actor, i: number) => ({
    name: a.name,
    type: "ELLIPSE",
    position: { x: i * 240, y: 100 },
    radius: 40,
    fill: { r: 0.3, g: 0.6, b: 1.0 },
    stroke: { r: 0.1, g: 0.2, b: 0.4 },
    text: a.name
  }))

  const edges: FigmaEdge[] = relationships.map((r: Relationship) => ({
    type: "LINE",
    points: [
      {
        x: actors.find((a) => a.id === r.from)?.x ?? 0,
        y: actors.find((a) => a.id === r.from)?.y ?? 0
      },
      {
        x: actors.find((a) => a.id === r.to)?.x ?? 200,
        y: actors.find((a) => a.id === r.to)?.y ?? 100
      }
    ]
  }))

  // Additional logic to POST to Figma goes here...
}
