/// <reference types="vite/client" />

// Única variável pública do app (Pitfall 12): nada de segredo nem de Supabase em VITE_*.
interface ImportMetaEnv {
  /** Origem do site com o manual (/ajuda/*). Ausente no build local → http://localhost:4321. */
  readonly VITE_SITE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
