'use client';
import { useEffect, useState } from 'react';
import Dash, { useUser } from '../../components/Dash';
import { db, run } from '../../lib/db';

function Rooms() {
  const { id } = useUser();
  const [rows, setRows] = useState([]);
  useEffect(() => { run(db().from('room_members').select('role, rooms(id, name, code)').eq('user_id', id)).then((d) => d && setRows(d)); }, [id]);
  return (<><h2>My Room</h2>
    {!rows.length && <p>Belum ada room. Buat atau gabung room dari <a href="/home">Home</a>.</p>}
    {rows.map(({ role, rooms: r }) => <a className="card row" key={r.id} href={`/room/${r.id}`}><b>{r.name}</b><span>Kode: {r.code}</span><span className="tag">{role}</span></a>)}
  </>);
}
export default function Page() { return <Dash page="room"><Rooms /></Dash>; }
