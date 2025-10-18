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
  relationships: Relationship[]
}

export async function sendCaseToFigma(_simResult: SimResult): Promise<void> {
  const token = import.meta.env.VITE_FIGMA_PERSONAL_TOKEN
  const fileId = import.meta.env.VITE_FIGMA_FILE_ID

  if (!token || !fileId) {
    throw new Error("Missing Figma credentials in .env")
  }

  // Placeholder for future logic – currently noop
}
