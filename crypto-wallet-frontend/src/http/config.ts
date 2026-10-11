// Where the API and the price stream live. In development the backend runs on port 4000;
// in production it is assumed to be on the same origin unless VITE_API_URL says otherwise.
export const API_URL: string =
  import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:4000' : '');
