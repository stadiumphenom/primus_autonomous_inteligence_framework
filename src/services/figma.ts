// src/services/figma.ts
export const FIGMA_API_KEY = import.meta.env.VITE_FIGMA_API_KEY || 
  'figd_nj28KsKCS2jXTi876uOGfUuOx72fVpnGrBwzg9-C'; // fallback

export const FIGMA_FILE_KEY = import.meta.env.VITE_FIGMA_FILE_KEY || ''; // add key after upload

export async function pushReflectionToFigma(summary: string, flags: string[]) {
  if (!FIGMA_FILE_KEY) {
    console.warn("No Figma file key set — skipping sync.");
    return;
  }

  const commentText = `ROSE Reflection Update:\n\n${summary}\n\nFlags:\n${flags.join("\n")}`;
  const res = await fetch(`https://api.figma.com/v1/files/${FIGMA_FILE_KEY}/comments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Figma-Token": FIGMA_API_KEY,
    },
    body: JSON.stringify({
      message: commentText,
      client_meta: { x: 300, y: 200 },
    }),
  });
  return res.ok;
}
