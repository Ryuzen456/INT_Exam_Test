'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '../lib/db';

const User = createContext(null);
export const useUser = () => useContext(User);
export const Name = () => useUser()?.name ?? '';

export default function Dash({ page, head, children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    let active = true;

    (async () => {
      const client = db();
      const { data: { session } } = await client.auth.getSession();
      if (!session) {
        if (active) router.replace('/login');
        return;
      }

      const uid = session.user.id;

      const { data: profile } = await client
        .from('profiles')
        .select('name')
        .eq('id', uid)
        .maybeSingle();

      const { data: adminRows, error: adminErr } = await client
        .from('room_members')
        .select('room_id')
        .eq('user_id', uid)
        .eq('role', 'admin')
        .limit(1);

      if (adminErr) {
        console.warn('Dash room_members check:', adminErr.message);
      }

      // Opsional: cek super admin via RPC jika sudah ada di DB
      let isSuper = false;
      const { data: superRes, error: superErr } = await client.rpc('is_super_admin', {
        p_user_id: uid,
      });
      if (!superErr && typeof superRes === 'boolean') {
        isSuper = superRes;
      }

      if (!active) return;
      setUser({
        id: uid,
        name: profile?.name ?? session.user.email,
        admin: Boolean(adminRows?.length) || isSuper,
      });
    })();

    return () => {
      active = false;
    };
  }, [router]);

  if (!user) return <p style={{ padding: 24 }}>Memuat…</p>;

  const link = (id, href, text) => (
    <a href={href} className={page === id ? 'on' : undefined}>
      {text}
    </a>
  );

  async function exit() {
  if (!confirm('Yakin mau keluar dari akun?')) return;
  try {
    await db().auth.signOut({ scope: 'local' });
  } catch {
    // abaikan error transisi saat keluar
  }
  window.location.replace('/login');
}
  return (
    <User.Provider value={user}>
      <div className="dash">
        <nav className="side">
          <img src="/assets/images/logo.png" alt="" />
          <p className="brand">Exam Test</p>
          {link('home', '/home', 'Home')}
          {link('ujian', '/ujian', 'Ujian')}
          {link('room', '/room', 'My Room')}
          {user.admin && link('anggota', '/anggota', 'Anggota')}
          {link('set', '/pengaturan', 'Pengaturan')}
          {link('help', '/bantuan', 'Bantuan')}
          <button className="exit" onClick={exit} aria-label="Exit">
            <img
              src="/assets/images/image.png"
              alt="Exit"
              style={{
                width: 'auto',
                height: '130px',
                maxWidth: '140px',
                objectFit: 'contain',
                display: 'block',
              }}
            />
          </button>
        </nav>
        <div>
          <header className="top">
            {head}
            <span className="ava">{user.name.slice(0, 2).toUpperCase()}</span>
            {user.name}
          </header>
          <main className="content">{children}</main>
        </div>
      </div>
    </User.Provider>
  );
}
