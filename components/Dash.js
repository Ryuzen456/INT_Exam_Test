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
    (async () => {
      const { data: { session } } = await db().auth.getSession();
      if (!session) return router.replace('/login');
      const { data } = await db().from('profiles').select('name').eq('id', session.user.id).single();
      const { data: admin } = await db().from('room_members').select('room_id').eq('user_id', session.user.id).eq('role', 'admin').limit(1);
      setUser({ id: session.user.id, name: data?.name ?? session.user.email, admin: !!admin?.length });
    })();
  }, [router]);
  if (!user) return <p style={{ padding: 24 }}>Memuat…</p>;
  const link = (id, href, text) => <a href={href} className={page === id ? 'on' : undefined}>{text}</a>;
 async function exit() { if (!confirm('Yakin mau keluar dari akun?')) return; await db().auth.signOut(); router.push('/login'); }
  return (<User.Provider value={user}><div className="dash">
    <nav className="side">
      <img src="/assets/images/logo.png" alt="" /><p className="brand">Exam Test</p>
      {link('home', '/home', 'Home')}{link('ujian', '/ujian', 'Ujian')}{link('room', '/room', 'My Room')}{user.admin && link('anggota', '/anggota', 'Anggota')}
      {link('set', '/pengaturan', 'Pengaturan')}{link('help', '/bantuan', 'Bantuan')}
      <button className="exit" onClick={exit} aria-label="Exit">
            <img
              src="/assets/images/image.png"
              alt="Exit"
              style={{
                width: "auto",
                height: "130px",
                maxWidth: "140px",
                objectFit: "contain",
                display: "block",
              }}
            />
          </button>
    </nav>
    <div>
      <header className="top">{head}<span className="ava">{user.name.slice(0, 2).toUpperCase()}</span>{user.name}</header>
      <main className="content">{children}</main>
    </div>
  </div></User.Provider>);
}