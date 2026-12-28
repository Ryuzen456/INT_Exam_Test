'use client';
import Dash, { useUser } from '../../components/Dash';
import { db, run, values } from '../../lib/db';

function Settings() {
  const user = useUser();
  async function rename(e) {
    const { name } = values(e);
    if (await run(db().from('profiles').update({ name }).eq('id', user.id))) location.reload();
  }
  async function password(e) {
    const form = e.currentTarget, f = values(e);
    if (await run(db().auth.updateUser({ password: f.password }))) { form.reset(); alert('Password diubah.'); }
  }
  return (<><h2>Pengaturan</h2>
    <form className="card stack" onSubmit={rename}><b>Nama</b><input name="name" defaultValue={user.name} required /><button className="btn">Simpan</button></form>
    <form className="card stack" onSubmit={password}><b>Password baru</b><input name="password" type="password" minLength={6} required /><button className="btn">Ubah password</button></form>
  </>);
}
export default function Page() { return <Dash page="set"><Settings /></Dash>; }
