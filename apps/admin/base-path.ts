// The admin is served under /admin, next to the store on one domain (vercel.json routes /admin/* to
// this app). Next.js adds it to <Link>, redirect() and the router; plain paths (next/image src,
// addresses built from request headers) add it themselves.
export const BASE_PATH = "/admin";
