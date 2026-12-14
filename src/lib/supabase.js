import { createClient } from '@supabase/supabase-js';

const envUrl = import.meta.env.VITE_SUPABASE_URL || '';
const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

const storedUrl = localStorage.getItem('ss_supabase_url') || '';
const storedKey = localStorage.getItem('ss_supabase_key') || '';

export const SUPABASE_URL = envUrl || storedUrl;
export const SUPABASE_ANON_KEY = envKey || storedKey;

export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase = isConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

export function saveRuntimeConfig(url, key) {
  localStorage.setItem('ss_supabase_url', url.trim());
  localStorage.setItem('ss_supabase_key', key.trim());
  window.location.reload();
}
