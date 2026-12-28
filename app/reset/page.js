'use client';
import { useRouter } from 'next/navigation';
import { Shell, Field } from '../../components/Auth';
import { db, run, values } from '../../lib/db';

export default function Reset() {
  const router = useRouter();
  async function save(e) {
    const f = values(e);
    if (f.password !== f.confirm) return alert('Konfirmasi password tidak sama.');
    if (await run(db().auth.updateUser({ password: f.password }))) { await db().auth.signOut(); alert('Kata sandi diubah. Silakan masuk.'); router.push('/login'); }
  }
  return (<Shell kind="recover">
    <h1 className="auth-card__title">Kata Sandi Baru</h1>
    <p className="auth-card__subtitle">Kata sandi baru Anda harus berbeda dari kata sandi sebelumnya</p>
    <form className="auth-form" onSubmit={save}>
      <Field name="password" type="password" placeholder="Password" eye="off" minLength={6} />
      <Field name="confirm" type="password" placeholder="Confirm Password" eye="off" />
      <button className="btn-submit">Reset kata sandi</button>
    </form>
  </Shell>);
}
