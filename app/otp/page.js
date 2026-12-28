'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shell } from '../../components/Auth';
import { db, run } from '../../lib/db';

export default function Otp() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [left, setLeft] = useState(59);
  useEffect(() => { if (!left) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);
  const email = () => sessionStorage.getItem('reset-email');
  async function verify(e) {
    e.preventDefault();
    if (await run(db().auth.verifyOtp({ email: email(), token: code, type: 'recovery' }))) router.push('/reset');
  }
  async function resend() { if (await run(db().auth.resetPasswordForEmail(email()))) setLeft(59); }
  return (<Shell kind="recover">
    <a className="back" href="/login">← Kembali ke Login</a>
    <h1 className="auth-card__title">Verification</h1>
    <p className="auth-card__subtitle">Masukkan kode 6 digit yang dikirim ke email Anda</p>
    <form className="auth-form" onSubmit={verify}>
      <input className="code" inputMode="numeric" autoComplete="one-time-code" aria-label="Kode OTP" pattern="[0-9]{6}" required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
      <p>Tidak menerima kode? <button type="button" className="resend" disabled={left > 0} onClick={resend}>Dapatkan kode OTP</button></p>
      <button className="btn-submit">Verify</button>
      {left > 0 && <p>Kirim ulang dalam 00:{String(left).padStart(2, '0')}</p>}
    </form>
  </Shell>);
}
