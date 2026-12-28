'use client';
import { useEffect, useState } from 'react';
import Dash from '../../components/Dash';
import { db, run } from '../../lib/db';

function List() {
  const [rows, setRows] = useState([]);
  useEffect(() => { run(db().from('exams').select('id, title, opens_at, closes_at, rooms(name)').order('opens_at')).then((d) => d && setRows(d)); }, []);
  const status = (x) => (Date.now() < Date.parse(x.opens_at) ? 'Terjadwal' : Date.now() < Date.parse(x.closes_at) ? 'Aktif' : 'Selesai');
  return (<><h2>Ujian</h2>
    {!rows.length && <p>Belum ada ujian. Guru atau admin bisa membuatnya di halaman room.</p>}
    {rows.map((x) => <a className="card row" key={x.id} href={`/ujian/${x.id}`}><b>{x.title}</b><span>{x.rooms?.name}</span><span className="tag">{status(x)}</span></a>)}
  </>);
}
export default function Page() { return <Dash page="ujian"><List /></Dash>; }
