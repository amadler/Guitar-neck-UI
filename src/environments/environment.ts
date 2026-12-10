export const environment = {
  production: false,
  apiUrl: 'http://localhost:3001',
  features: {
    chatEnabled: true,
    /** Use AG-UI protocol for chat transport instead of NDJSON */
    useAgUi: false,
  }
};