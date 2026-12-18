export const clientEnv = {
  appName: import.meta.env.VITE_APP_NAME || 'SafeExam',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api',
  socketUrl: import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000',
} as const;
