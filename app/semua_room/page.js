'use client';
import { useEffect, useState } from 'react';
import { db } from '../../lib/db';

export default function SemuaRoom() {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    const load = async () => {
      const { data } = await db().rpc('semua_room');
      if (data) setRows(data);
    };
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);
  return (<>
    <h2>Semua Room</h2>
    <div className="table"><table>
      <thead><tr><th>Room Name</th><th>Room Code</th><th>Role</th><th>Members</th><th>Action</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.id}>
        <td>{r.name}</td>
        <td>{r.code ?? 'Tersembunyi'}</td>
        <td>{r.role && r.role !== 'student' ? r.role : '-'}</td>
        <td>{r.jumlah} Orang</td>
        <td>{r.role ? <a href={`/room/${r.id}`}>Buka</a> : 'Gabung pakai kode'}</td>
      </tr>)}</tbody>
    </table></div>
  </>);
}
