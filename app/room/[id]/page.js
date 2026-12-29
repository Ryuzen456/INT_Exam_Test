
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
    const [room, members, exams] = await Promise.all([
      run(db().from('rooms').select('name, code, owner_id').eq('id', id).maybeSingle()),
      run(db().from('room_members').select('user_id, role, profiles(name)').eq('room_id', id)),
      run(db().from('exams').select('id, title, opens_at').eq('room_id', id).order('opens_at')),
    ]);
    if (!members || !exams) return;
    if (!room) {
      setData({ missing: true });
      return;
    }

    const myRole = members.find((m) => m.user_id === me)?.role;
    let emails = {};
    if (myRole === 'admin') {
      const list = await run(db().rpc('member_emails', { r: id }));
      emails = Object.fromEntries((list || []).map((x) => [x.user_id, x.email]));
    }
    setData({ room, members, exams, emails });
  }, [id, me]);

  useEffect(() => { load(); }, [load]);
  if (!data) return <p>Memuat…</p>;
  if (data.missing) return <p>Room tidak ditemukan.</p>;

  const { room, members, exams, emails } = data;
  const role = members.find((m) => m.user_id === me)?.role;
  const member = () => db().from('room_members');

  async function setRole(user, next) {
    await run(member().update({ role: next }).eq('room_id', id).eq('user_id', user));
    load();
  }

  async function kick(user) {
    if (confirm('Keluarkan anggota ini?')) {
      await run(member().delete().eq('room_id', id).eq('user_id', user));
      load();
    }
  }

  async function addExam(e) {
    const form = e.currentTarget;
    const f = values(e);
    const openMs = Date.parse(f.opens);
    const closeMs = Date.parse(f.closes);
    const minutes = Number(f.minutes);

    if (Number.isNaN(openMs) || Number.isNaN(closeMs)) {
      return alert('Tanggal/jam mulai dan selesai tidak valid.');
    }
    if (closeMs <= openMs) {
      return alert('Jam selesai harus lebih besar dari jam mulai.');
    }
    if (!Number.isFinite(minutes) || minutes <= 0) {
      return alert('Durasi ujian harus lebih dari 0 menit.');
    }

    const row = {
      room_id: id,
      title: f.title.trim(),
      code: f.code.trim(),
      minutes,
      opens_at: new Date(openMs).toISOString(),
      closes_at: new Date(closeMs).toISOString(),
    };

    const { error } = await db().from('exams').insert(row);
    if (error) {
      if (error.message?.includes('exams_check')) {
        return alert('Gagal buat ujian: jam selesai harus lebih besar dari jam mulai.');
      }
      if (error.message?.includes('exams_minutes_check')) {
        return alert('Gagal buat ujian: durasi harus lebih dari 0 menit.');
      }
      return alert(error.message);
    }

    form.reset();
    load();
  }

  return (<>
    <h2>{room.name} · kode {room.code}</h2>
    <h2>Ujian</h2>
    {!exams.length && <p>Belum ada ujian.</p>}
    {exams.map((x) => (
      <a className="card row" key={x.id} href={`/ujian/${x.id}`}>
        <b>{x.title}</b>
        <span>{new Date(x.opens_at).toLocaleString('id-ID')}</span>
      </a>
    ))}
    {role !== 'student' && (
      <form className="card stack" onSubmit={addExam}>
        <b>Buat ujian</b>
        <input name="title" placeholder="Judul ujian" required />
        <input name="code" placeholder="Kode ujian" required />
        <label>Dibuka <input name="opens" type="datetime-local" required /></label>
        <label>Ditutup <input name="closes" type="datetime-local" required /></label>
        <input name="minutes" type="number" min="1" placeholder="Durasi (menit)" required />
        <button className="btn">+ Buat Ujian</button>
      </form>
    )}
    {role !== 'student' && (<>
      <h2>Anggota ({members.length})</h2>
      <div className="table"><table><tbody>{members.map((m) => (
        <tr key={m.user_id}>
          <td>{m.profiles?.name}</td>
          {role === 'admin' && <td>{emails[m.user_id]}</td>}
          <td>{role === 'admin' && m.user_id !== room.owner_id
            ? <>
                <select value={m.role} onChange={(e) => setRole(m.user_id, e.target.value)}>
                  <option>admin</option>
                  <option>teacher</option>
                  <option>student</option>
                </select>{' '}
                <button onClick={() => kick(m.user_id)}>Keluarkan</button>
              </>
            : m.role}</td>
        </tr>
      ))}</tbody></table></div>
    </>)}
  </>);
}
export default function Page() { return <Dash page="room"><Room /></Dash>; }
