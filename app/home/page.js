'use client';
import { useCallback, useEffect, useState } from 'react';
import Dash, { Name, useUser } from '../../components/Dash';
import { db, run, values } from '../../lib/db';

function Content() {
  const { id } = useUser();
  const [rows, setRows] = useState([]);

  const load = useCallback(async () => {
    const data = await run(
      db()
        .from('room_members')
        .select('role, rooms(id, name, code, room_members(count))')
        .eq('user_id', id)
    );
    if (data) setRows(data);
  }, [id]);

  useEffect(() => {
    load();
    // room baru muncul sendiri tanpa refresh
    const t = setInterval(async () => {
      const { data } = await db()
        .from('room_members')
        .select('role, rooms(id, name, code, room_members(count))')
        .eq('user_id', id);
      if (data) setRows(data);
    }, 4000);
    return () => clearInterval(t);
  }, [load, id]);

  async function hapus(r) {
    if (
      !confirm(
        `Hapus room "${r.name}" (${r.code})? Semua ujian, soal, dan nilai di dalamnya ikut terhapus permanen.`
      )
    )
      return;
    if (await run(db().from('rooms').delete().eq('id', r.id))) load();
  }

  async function create() {
    const name = prompt('Nama room baru:')?.trim();
    if (!name) return;
    const code = await run(db().rpc('create_room', { room_name: name }));
    if (code) {
      alert(`Room dibuat. Kode: ${code}`);
      load();
    }
  }

  async function join(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const { code } = values(e);
    if (await run(db().rpc('join_room', { room_code: code }))) {
      form.reset();
      load();
    }
  }

  return (
    <>
      <section className="card">
        <h2>
          Selamat Datang, <Name />!
        </h2>
        <p>Kelola room dan ikuti ujian dengan mudah</p>
      </section>
      <div className="two">
        <section className="card">
          <h2>Buat Room Baru</h2>
          <p>Mulai room baru untuk membuat ujian atau mengelola peserta.</p>
          <button className="btn" onClick={create}>
            + Room
          </button>
        </section>
        <section className="card">
          <h2>Gabung Ke Room</h2>
          <p>Masukkan kode room untuk bergabung</p>
          <form className="join" onSubmit={join}>
            <input
              name="code"
              required
              placeholder="Masukkan kode room.."
              aria-label="Kode room"
            />
            <button className="btn">JOIN</button>
          </form>
        </section>
      </div>
      <h2>Last Room</h2>
      <div className="table">
        <table>
          <thead>
            <tr>
              <th>Room Name</th>
              <th>Room Code</th>
              <th>Role</th>
              <th>Members</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ role, rooms: r }) => (
              <tr key={r.code}>
                <td>{r.name}</td>
                <td>{r.code}</td>
                <td>{role === 'student' ? '-' : role}</td>
                <td>{r.room_members[0].count} Orang</td>
                <td>
                  <a className="act-open" href={`/room/${r.id}`}>
                    Buka
                  </a>
                  {role === 'admin' && (
                    <>
                      {' '}
                      <button
                        type="button"
                        className="act-del"
                        onClick={() => hapus(r)}
                      >
                        Hapus
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function Home() {
  return (
    <Dash page="home">
      <Content />
    </Dash>
  );
}
