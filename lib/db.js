import { createClient } from '@supabase/supabase-js';

let client;
export function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) { alert('Database belum diatur. Isi .env.local dulu.'); throw new Error('Supabase belum diatur'); }
  return (client ??= createClient(url, key));
}

export async function run(request) {
  const { data, error } = await request;
  if (error) { alert(error.message); return null; }
  return data ?? true;
}

export const google = () => run(db().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${location.origin}/home` } }));

export const values = (e) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)); };

export const urlGambar = (path) => db().storage.from('soal').getPublicUrl(path).data.publicUrl;