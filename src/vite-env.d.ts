/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_ANON_KEY: string
  readonly VITE_FIGMA_API_KEY=figd_nj28KsKCS2jXTi876uOGfUuOx72fVpnGrBwzg9-C
  readonly VITE_FIGMA_FILE_KEY=     # leave blank until upload
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
