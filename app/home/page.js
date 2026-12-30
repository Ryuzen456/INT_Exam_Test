'use client';
import { useCallback, useEffect, useState } from 'react';
import Dash, { Name, useUser } from '../../components/Dash';
import { db, run, values } from '../../lib/db';

function Content() {
  const { id } = useUser();
  const [rooms, setRooms] = useState([]);
  const [membershipMap, setMembershipMap] = useState({});

  const load = useCallback(async () => {
    const allRooms = await run(
      db()
        .from('rooms')
        .select('id, name, code, created_at')
        .order('created_at', { ascending: false })
    );
    if (Array.isArray(allRooms)) {
      setRooms(allRooms);
    }

    if (!id) {
      setMembershipMap({});
      return;
    }

    const myMemberships = await run(
      db()
        .from('room_members')
        .select('room_id, role')
        .eq('user_id', id)
    );

    if (Array.isArray(myMemberships)) {
      const map = {};
      for (const m of myMemberships) {
        map[m.room_id] = m.role;
      }
      setMembershipMap(map);
    }
  }, [id]);

  useEffect(() => {
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [load]);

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

  async function joinByCode(code) {
    const clean = (code || '').trim();
    if (!clean) return;
    const roomId = await run(db().rpc('join_room', { room_code: clean }));
    if (roomId) {
      await load();
    }
  }

  async function join(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const { code } = values(e);
    const roomId = await run(db().rpc('join_room', { room_code: code }));
    if (roomId) {
      form.reset();
      await load();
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
      <h2>Semua Room</h2>
      <div className="table">
        <table>
          <thead>
            <tr>
              <th>Room Name</th>
              <th>Room Code</th>
              <th>Status / Role</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {rooms.map((r) => {
              const role = membershipMap[r.id] || null;
              const isMember = Boolean(role);

              return (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td>{r.code}</td>
                  <td>
                    {!isMember
                      ? 'Belum join'
                      : role === 'student'
                      ? 'student'
                      : role}
                  </td>
                  <td>
                    {isMember ? (
                      <a className="act-open" href={`/room/${r.id}`}>
                        Buka
                      </a>
                    ) : (
                      <button
                        type="button"
                        className="act-open"
                        onClick={() => joinByCode(r.code)}
                      >
                        Gabung
                      </button>
                    )}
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
              );
            })}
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
