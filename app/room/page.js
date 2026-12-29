// Taruh di: app/room/page.js
'use client';
import { useEffect, useState } from 'react';
import Dash, { useUser } from '../../components/Dash';
import { db, run } from '../../lib/db';

function Rooms() {
  const { id } = useUser();
  const [rows, setRows] = useState([]);

  async function load() {
    const d = await run(
      db()
        .from('room_members')
        .select('role, rooms(id, name, code, owner_id)')
        .eq('user_id', id)
    );
    if (d) setRows(d.filter((x) => x.rooms));
  }

  useEffect(() => { load(); }, [id]);

  async function removeRoom(e, roomId) {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm('Hapus room ini?')) return;
    const ok = await run(db().rpc('delete_room', { target_room: roomId }));
    if (ok) load();
  }

  return (
    <>
      <h2>My Room</h2>
      {!rows.length && <p>Belum ada room. Buat atau gabung room dari <a href="/home">Home</a>.</p>}
      {rows.map(({ role, rooms: r }) => {
        const showDelete = role === 'admin' || r.owner_id === id;
        return (
          <a className="card row" key={r.id} href={`/room/${r.id}`}>
            <b>{r.name}</b>
            <span>Kode: {r.code}</span>
            {role !== 'student' && <span className="tag">{role}</span>}
            {showDelete && (
              <button type="button" onClick={(e) => removeRoom(e, r.id)}>
                Hapus
              </button>
            )}
          </a>
        );
      })}
    </>
  );
}
export default function Page() { return <Dash page="room"><Rooms /></Dash>; }
