'use client';
import { useCallback, useEffect, useState } from 'react';
import Dash from '../../components/Dash';
import { db, run } from '../../lib/db';

function Members() {
  const [rows, setRows] = useState(null);
  const [cari, setCari] = useState('');
  const load = useCallback(async () => { const { data, error } = await db().rpc('all_members'); if (!error) setRows(data); }, []);
  useEffect(() => { run(db().rpc('all_members')).then((d) => d && setRows(d)); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load]);
  async function setRole(m, role) {
    await run(db().from('room_members').update({ role }).eq('room_id', m.room_id).eq('user_id', m.user_id));
    load();
  }
  if (!rows) return <p>Memuat…</p>;
  const tampil = rows.filter((m) => `${m.name} ${m.email} ${m.room} ${m.code}`.toLowerCase().includes(cari.toLowerCase()));
  return (<><h2>Semua Anggota ({tampil.length})</h2>
    <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nama, email, atau room..." style={{ padding: 12, font: 'inherit' }} />
    <div className="table"><table><thead><tr><th>Nama</th><th>Email</th><th>Room</th><th>Role</th></tr></thead>
      <tbody>{tampil.map((m) => <tr key={m.room_id + m.user_id}><td>{m.name}</td><td>{m.email}</td><td>{m.room} ({m.code})</td>
        <td>{m.locked ? `${m.role} (tetap)` : <select value={m.role} onChange={(e) => setRole(m, e.target.value)}><option>admin</option><option>teacher</option><option>student</option></select>}</td></tr>)}</tbody></table></div>
    {!rows.length && <p>Belum ada room yang kamu admini.</p>}
  </>);
}
export default function Page() { return <Dash page="anggota"><Members /></Dash>; }
