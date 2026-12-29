'use client';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Dash, { useUser } from '../../../components/Dash';
import { db, run, values } from '../../../lib/db';

function Room() {
  const { id } = useParams();
  const me = useUser().id;
  const [data, setData] = useState(null);
  const load = useCallback(async () => {
    const [room, members, exams, emails] = await Promise.all([
      run(db().from('rooms').select('name, code, owner_id').eq('id', id).single()),
      run(db().from('room_members').select('user_id, role, profiles(name)').eq('room_id', id)),
      run(db().from('exams').select('id, title, opens_at').eq('room_id', id).order('opens_at')),
      run(db().rpc('member_emails', { r: id }))]);
    if (room && members && exams) setData({ room, members, exams, emails: Object.fromEntries((emails || []).map((x) => [x.user_id, x.email])) });
  }, [id]);
  useEffect(() => { load(); }, [load]);
  if (!data) return <p>Memuat…</p>;
  const { room, members, exams, emails } = data;
  const role = members.find((m) => m.user_id === me)?.role;
  const member = () => db().from('room_members');
  async function setRole(user, next) { await run(member().update({ role: next }).eq('room_id', id).eq('user_id', user)); load(); }
  async function kick(user) { if (confirm('Keluarkan anggota ini?')) { await run(member().delete().eq('room_id', id).eq('user_id', user)); load(); } }
  async function addExam(e) {
    const form = e.currentTarget, f = values(e);
    const row = { room_id: id, title: f.title, code: f.code, minutes: Number(f.minutes), opens_at: new Date(f.opens).toISOString(), closes_at: new Date(f.closes).toISOString() };
    if (await run(db().from('exams').insert(row))) { form.reset(); load(); }
  }
  return (<>
    <h2>{room.name} · kode {room.code}</h2>
    <h2>Ujian</h2>
    {!exams.length && <p>Belum ada ujian.</p>}
    {exams.map((x) => <a className="card row" key={x.id} href={`/ujian/${x.id}`}><b>{x.title}</b><span>{new Date(x.opens_at).toLocaleString('id-ID')}</span></a>)}
    {role !== 'student' && <form className="card stack" onSubmit={addExam}><b>Buat ujian</b>
      <input name="title" placeholder="Judul ujian" required /><input name="code" placeholder="Kode ujian" required />
      <label>Dibuka <input name="opens" type="datetime-local" required /></label><label>Ditutup <input name="closes" type="datetime-local" required /></label>
      <input name="minutes" type="number" min="1" placeholder="Durasi (menit)" required /><button className="btn">+ Buat Ujian</button></form>}
    {role !== 'student' && <><h2>Anggota ({members.length})</h2>
    <div className="table"><table><tbody>{members.map((m) => <tr key={m.user_id}><td>{m.profiles?.name}</td>{role === 'admin' && <td>{emails[m.user_id]}</td>}
      <td>{role === 'admin' && m.user_id !== room.owner_id && m.user_id !== me
        ? <><select value={m.role} onChange={(e) => setRole(m.user_id, e.target.value)}><option>admin</option><option>teacher</option><option>student</option></select> <button onClick={() => kick(m.user_id)}>Keluarkan</button></>
        : m.role}</td></tr>)}</tbody></table></div></>}
  </>);
}
export default function Page() { return <Dash page="room"><Room /></Dash>; }