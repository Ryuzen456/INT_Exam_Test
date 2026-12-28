'use client';
import { useRouter } from 'next/navigation';
import { Shell, Field, Social } from '../../components/Auth';
import { db, run, values } from '../../lib/db';

export default function Register() {
  const router = useRouter();
  async function register(e) {
    const f = values(e);
    if (f.password !== f.confirm) return alert('Konfirmasi password tidak sama.');
    const data = await run(db().auth.signUp({ email: f.email, password: f.password, options: { data: { username: f.username }, emailRedirectTo: `${location.origin}/home` } }));
    if (!data) return;
    if (data.session) router.push('/home'); else alert('Cek email kamu untuk konfirmasi akun.');
  }
  return (<Shell kind="register">
    <Social tab="register" label="Daftar Dengan Google" />
    <form className="auth-form" onSubmit={register}>
      <Field name="username" placeholder="Username" />
      <Field name="email" type="email" placeholder="Email" />
      <Field name="password" type="password" placeholder="Password" eye="off" minLength={6} />
      <Field name="confirm" type="password" placeholder="Confirm Password" eye="off" />
      <label className="terms"><input className="terms__box" type="checkbox" required /><span className="terms__text">Saya setuju dengan <a href="#">Syarat &amp; Ketentuan</a><br />dan <a href="#">Kebijakan Privasi</a></span></label>
      <button className="btn-submit">Daftar</button>
    </form>
    <a className="auth-switch" href="/login">Sudah punya akun? <span>masuk di sini</span></a>
  </Shell>);
}
