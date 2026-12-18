/// <reference types="vite/client" />

// Only public non-secret configuration may use the VITE_ prefix,
// because Vite bundles all VITE_ variables into client-side JavaScript.
interface ImportMetaEnv {
  readonly VITE_APP_NAME?: string;
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_SOCKET_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
