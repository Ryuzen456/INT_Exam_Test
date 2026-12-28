'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shell, Field, Social } from '../../components/Auth';
import { db, run, values } from '../../lib/db';

export default function Login() {
  const router = useRouter();
  const [forgot, setForgot] = useState(false);
  async function login(e) {
    const f = values(e);
    if (await run(db().auth.signInWithPassword({ email: f.email, password: f.password }))) router.push('/home');
  }
  async function send(e) {
    const { email } = values(e);
    if (await run(db().auth.resetPasswordForEmail(email))) { sessionStorage.setItem('reset-email', email); router.push('/otp'); }
  }
  const panel = forgot && (<div className="forgot-panel" role="dialog" aria-label="Lupa Kata Sandi" onKeyDown={(e) => e.key === 'Escape' && setForgot(false)}>
    <button type="button" className="back" onClick={() => setForgot(false)}>← Kembali ke Login</button>
    <span className="forgot-panel__icon"><img src="/assets/icons/password-lock.svg" alt="" width="36" /></span>
    <h2>Lupa Kata Sandi?</h2><p>Masukkan email Anda untuk menerima<br />kode verifikasi</p>
    <form onSubmit={send}><Field name="email" type="email" placeholder="Email" autoFocus /><button className="btn-submit">Continue</button></form>
  </div>);
  return (<Shell kind="login" overlay={panel}>
    <Social tab="login" label="Masuk Dengan Google" />
    <form className="auth-form" onSubmit={login}>
      <Field name="email" type="email" placeholder="Email" />
      <Field name="password" type="password" placeholder="Password" />
      <button type="button" className="link-forgot" onClick={() => setForgot(true)}>Lupa kata sandi?</button>
      <button className="btn-submit">Masuk</button>
    </form>
    <a className="auth-switch" href="/register">Belum punya akun? <span>Daftar Sekarang</span></a>
  </Shell>);
}
