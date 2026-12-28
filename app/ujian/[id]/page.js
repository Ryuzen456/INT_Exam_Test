'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Dash, { useUser } from '../../../components/Dash';
import Guru from '../../../components/Guru';
import Kerjakan from '../../../components/Kerjakan';
import { db, run } from '../../../lib/db';

function Exam() {
  const { id } = useParams();
  const me = useUser().id;
  const [info, setInfo] = useState(null);
  useEffect(() => { (async () => {
    const x = await run(db().from('exams').select('title, room_id').eq('id', id).single());
    if (!x) return;
    const m = await run(db().from('room_members').select('role').eq('room_id', x.room_id).eq('user_id', me).single());
    if (m) setInfo({ title: x.title, role: m.role });
  })(); }, [id, me]);
  if (!info) return <p>Memuat…</p>;
  return (<><h2>{info.title}</h2>{info.role === 'student' ? <Kerjakan id={id} title={info.title} /> : <Guru id={id} />}</>);
}
export default function Page() { return <Dash page="ujian"><Exam /></Dash>; }
