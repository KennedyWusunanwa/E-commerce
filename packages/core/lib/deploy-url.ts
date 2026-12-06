// The apps' public addresses, worked out once per build by each app's next.config.ts. No imports:
// the config files load this before any path alias exists.

// The value the Vercel env template ships with ("https://YOUR-PROJECT.vercel.app").
const PLACEHOLDER = /your-project/i;

function configured(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && !PLACEHOLDER.test(trimmed) ? trimmed : undefined;
}

// On Vercel, the project's production domain (set by Vercel for every build).
function vercelOrigin(env: NodeJS.ProcessEnv): string | undefined {
  const host = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  return host ? `https://${host}` : undefined;
}

// NEXT_PUBLIC_SITE_URL when it holds a real address, else the Vercel production domain.
// undefined = neither is known (local development keeps its localhost default).
export function deploySiteUrl(env: NodeJS.ProcessEnv = process.env): string | undefined {
  return configured(env.NEXT_PUBLIC_SITE_URL) ?? vercelOrigin(env);
}

// NEXT_PUBLIC_ADMIN_URL when it holds a real address, else the admin's path on the Vercel domain
// (both apps are services of one project there).
export function deployAdminUrl(base_path: string, env: NodeJS.ProcessEnv = process.env): string | undefined {
  const origin = vercelOrigin(env);
  return configured(env.NEXT_PUBLIC_ADMIN_URL) ?? (origin ? `${origin}${base_path}` : undefined);
}

// The two addresses as build-time values for next.config's `env`, leaving out unknown ones.
export function deployUrlEnv(base_path: string, env: NodeJS.ProcessEnv = process.env): Record<string, string> {
  const site_url = deploySiteUrl(env);
  const admin_url = deployAdminUrl(base_path, env);
  return {
    ...(site_url ? { NEXT_PUBLIC_SITE_URL: site_url } : {}),
    ...(admin_url ? { NEXT_PUBLIC_ADMIN_URL: admin_url } : {}),
  };
}
