'use client';
import { useState } from 'react';
import { google } from '../lib/db';

export function Shell({ kind, children, overlay }) {
  return (<div className="auth"><div className="auth-stage">
    <section className="auth-brand">
      <img className="auth-brand__illustration" src="/assets/images/logo.png" alt="" />
      <p className="auth-brand__title">Exam Test</p>
      <p className="auth-brand__tagline">Ujian Online Aman, fair dan Terpecaya</p>
      {overlay}
    </section>
    <main className={`auth-card auth-card--${kind}`}>{children}</main>
  </div></div>);
}

const icons = { email: ['mail', 'mail'], username: ['person', 'person'] };
export function Field({ name, placeholder, type = 'text', eye = 'on', ...rest }) {
  const [show, setShow] = useState(false);
  const secret = type === 'password';
  const [kind, file] = icons[name] ?? ['lock', 'password-lock'];
  return (<div className="field">
    <img className={`field__icon field__icon--${kind}`} src={`/assets/icons/${file}.svg`} alt="" />
    <input className={`field__input${secret ? ' field__input--password' : ''}`} name={name} type={secret && show ? 'text' : type} placeholder={placeholder} aria-label={placeholder} required {...rest} />
    {secret && <button type="button" className={`field__eye field__eye--${eye === 'on' ? 'login' : 'register'}`} onClick={() => setShow(!show)} aria-label="Tampilkan password" aria-pressed={show}>
      <img src={`/assets/icons/eye-${(eye === 'on') !== show ? 'on' : 'off'}.svg`} alt="" />
    </button>}
  </div>);
}

export function Social({ tab, label }) {
  const cls = (t) => `auth-toggle__tab${t === tab ? ' is-active' : ''}`;
  return (<>
    <nav className="auth-toggle"><a className={cls('login')} href="/login">Masuk</a><a className={cls('register')} href="/register">Daftar</a></nav>
    <h1 className="auth-card__title">{tab === 'login' ? 'Selamat Datang!' : 'Buat Akun Baru'}</h1>
    <p className="auth-card__subtitle">{tab === 'login' ? 'Masuk Ke akun Anda Untuk Melanjutkan' : 'Daftar untuk mulai menggunakan INT Exam Room'}</p>
    <button className="btn-google" type="button" onClick={google}>
      <span className="btn-google__logo"><img src="/assets/images/google-g.png" alt="" /></span><span className="btn-google__label">{label}</span>
    </button>
    <div className="divider" role="separator"><span>atau</span></div>
  </>);
}
