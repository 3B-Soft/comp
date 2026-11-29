// Resolve at request time. Vercel supplies the binding only inside the calling function.
export function getServerApiUrl() {
  return (
    process.env.COMP_API_INTERNAL_URL ||
    process.env.BACKEND_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.API_BASE_URL ||
    'http://localhost:3333'
  ).replace(/\/+$/, '');
}
