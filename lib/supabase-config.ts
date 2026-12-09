// Next.js inlines these literal environment references in the browser build.
export function supabaseSettings() {
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL?.trim(),
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim(),
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(),
  };
}

export function isPrivilegedSupabaseKey(value: string | undefined): boolean {
  if (!value) return false;
  if (value.startsWith('sb_secret_')) return true;
  const parts = value.split('.');
  if (parts.length !== 3) return false;
  try {
    const payload = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(payload)?.role === 'service_role';
  } catch {
    return false;
  }
}

export function getPublicSupabaseConfig({ url, publishableKey, anonKey } = supabaseSettings()) {
  const key = publishableKey || anonKey;
  if (!url || !/^https?:\/\//i.test(url) || !key || isPrivilegedSupabaseKey(key)) return null;
  try {
    new URL(url);
    return { url, key };
  } catch {
    return null;
  }
}
