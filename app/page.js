'use client';
import { useEffect, useState } from 'react';

const CSS = `
html{scroll-behavior:smooth}
.site-header{position:sticky;top:0;z-index:20;box-shadow:0 2px 12px #0002}
.landing{min-height:calc(100vh - 103px)}
.features a.feature{color:inherit;padding:8px 12px 8px 0;border-radius:14px;transition:.2s}
.features a.feature:hover{transform:translateY(-6px);background:#fffc;box-shadow:0 8px 20px #0002}
.btn-cta{transition:.2s}.btn-cta:hover{transform:translateY(-3px);box-shadow:0 10px 24px #0f9a7366}
.site-nav__link:hover{color:#0f9a73}
.turun{margin-top:28px;color:#0f9a73;font-size:18px;animation:naik 1.6s ease-in-out infinite;align-self:flex-start}
.hero__title,.hero__lead,.btn-cta{animation:masuk .7s ease both}.hero__lead{animation-delay:.15s}
@keyframes masuk{from{opacity:0;transform:translateY(24px)}}
@keyframes naik{50%{transform:translateY(7px)}}
.info{padding:80px 24px;scroll-margin-top:100px}
.info>*{max-width:1100px;margin-left:auto;margin-right:auto;transform:translateY(30px);transition:transform .6s}
.info.tampil>*{transform:none}
.info h2{font-size:38px;text-align:center;margin-bottom:36px}
.info h2::after{content:'';display:block;width:70px;height:5px;border-radius:5px;background:#0f9a73;margin:12px auto 0}
.info .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:24px}
.info article{background:#fff;border-radius:20px;padding:28px;border-top:6px solid #0f9a73;box-shadow:0 8px 24px #20304e1f;transition:.2s}
.info article:hover{transform:translateY(-8px)}
.info article b{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:#e3f7f0;font-size:26px;margin-bottom:16px}
.info p,.info li{line-height:1.7}.info article p{margin-top:10px;color:#4a5568}
#tentang{background:#20304e;color:#fff;text-align:center}
.langkah{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px;counter-reset:n;list-style:none;padding:0;margin-top:36px;margin-bottom:36px}
.langkah li{counter-increment:n;background:#ffffff14;border-radius:18px;padding:24px}
.langkah li::before{content:counter(n);display:grid;place-items:center;width:44px;height:44px;margin:0 auto 12px;border-radius:50%;background:#29c32f}
.unduh{display:inline-block;background:#0f9a73;color:#fff;padding:14px 30px;border-radius:30px}
#bantuan{background:#eef3fc}
.info details{max-width:800px;background:#fff;border-radius:16px;padding:20px 24px;margin-bottom:14px;box-shadow:0 4px 12px #0001}
.info summary{cursor:pointer;font-weight:700;font-size:18px}.info details p{margin-top:12px}
.kaki{text-align:center;padding:24px;background:#20304e;color:#fff}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
`;
const FITUR = [
  ['Aman dan Terpercaya', 'Siswa yang menekan tombol terlarang atau meninggalkan jendela ujian dibanned. Guru dan admin bisa membuka ban.'],
  ['Monitoring Ujian', 'Guru melihat siapa yang sedang mengerjakan, sudah mengirim, atau dibanned.'],
  ['Penilaian Otomatis', 'Soal pilihan ganda dan benar/salah dinilai dari kunci jawaban. Nilai hanya terlihat oleh guru dan admin.'],
  ['Safe Exam Browser', 'Ujian bisa diwajibkan lewat SEB supaya perangkat siswa terkunci selama mengerjakan.'],
];
const BANTUAN = [
  ['Bagaimana cara bergabung ke room?', 'Masuk ke akun, lalu ketik kode room dari guru di kotak Gabung Ke Room.'],
  ['Apa bedanya kode room dan kode ujian?', 'Kode room untuk bergabung. Kode ujian diberikan guru saat ujian akan dimulai.'],
  ['Saya dibanned, harus bagaimana?', 'Laporkan ke guru atau admin. Mereka bisa membuka ban dari halaman ujian.'],
  ['Saya lupa kata sandi', 'Tekan Lupa kata sandi di halaman Masuk, lalu ikuti petunjuk di email.'],
];

export default function Page() {
  const [active, setActive] = useState('');
  useEffect(() => {
    const see = new IntersectionObserver((list) => list.forEach((x) => {
      if (!x.isIntersecting) return;
      x.target.classList.add('tampil');
      if (x.target.id) setActive(`#${x.target.id}`); else if (x.target.classList.contains('hero')) setActive('');
    }), { rootMargin: '-35% 0px -45% 0px' });
    document.querySelectorAll('.hero, .info').forEach((el) => see.observe(el));
    return () => see.disconnect();
  }, []);
  return (<>
    <style>{CSS}</style>
    <header className="site-header">
    <img className="site-header__logo" src="/assets/images/logo.png" alt="Logo INT Exam Test" width="136" height="90" />
    <p className="site-header__brand">Exam Test</p>
    <nav className="site-nav" aria-label="Navigasi utama">
      {[['', 'Beranda'], ['#fitur', 'Fitur'], ['#tentang', 'Tentang'], ['#bantuan', 'Bantuan']].map(([hash, text]) => (
        <a key={text} className={`site-nav__link${active === hash ? ' is-active' : ''}`} href={hash || '#'} onClick={() => setActive(hash)}>{text}</a>
      ))}
    </nav>
  </header>
    <div className="landing">
      

  <main className="hero">
    <h1 className="hero__title">Ujian Online<br />yang Tertib dan Terpantau</h1>
    <p className="hero__lead">Platform ujian modern dengan penguncian Safe Exam Browser, penilaian otomatis, dan pemantauan status siswa.</p>
    <a className="btn-cta" href="/login">
      <span>Masuk</span>
      <img src="/assets/icons/arrow-right.svg" alt="" width="26" height="27" />
    </a>

    <a className="turun" href="#fitur">Lihat selengkapnya ↓</a>
    <ul className="features">
      <li><a className="feature" href="#fitur" onClick={() => setActive("#fitur")}>
        <span className="feature__icon feature__icon--shield"><img src="/assets/icons/shield-check.svg" alt="" width="43" height="48" /></span>
        <span className="feature__text">Aman dan Terpercaya</span>
      </a></li>
      <li><a className="feature" href="#fitur" onClick={() => setActive("#fitur")}>
        <span className="feature__icon feature__icon--monitor"><img src="/assets/icons/monitor-bars.svg" alt="" width="38" height="47" /></span>
        <span className="feature__text">Monitoring Ujian</span>
      </a></li>
      <li><a className="feature" href="#fitur" onClick={() => setActive("#fitur")}>
        <span className="feature__icon feature__icon--bolt"><img src="/assets/icons/bolt.svg" alt="" width="34" height="61" /></span>
        <span className="feature__text">Penilaian Otomatis</span>
      </a></li>
      <li><a className="feature" href="#fitur" onClick={() => setActive("#fitur")}>
        <span className="feature__icon feature__icon--lock"><img src="/assets/icons/lock.svg" alt="" width="44" height="51" /></span>
        <span className="feature__text">Kompatibel dengan SEB</span>
      </a></li>
    </ul>
  </main>

  <footer className="seb-bar">
    <img className="seb-bar__icon" src="/assets/icons/shield-seb.svg" alt="" width="55" height="61" />
    <p>Didukung oleh Safe Exam Browser (SEB) untuk mengunci perangkat selama ujian berlangsung</p>
  </footer>
    </div>
    <section className="info" id="fitur"><h2>Fitur</h2>
      <div className="grid">{FITUR.map(([t, d], i) => <article key={t}><b aria-hidden="true">{['🛡️', '📊', '⚡', '🔒'][i]}</b><h3>{t}</h3><p>{d}</p></article>)}</div></section>
    <section className="info" id="tentang"><h2>Tentang</h2>
      <p>INT Exam Test adalah website ujian online untuk sekolah. Begini cara pakainya.</p>
      <ol className="langkah"><li>Masuk atau daftar akun</li><li>Buat room, atau gabung dengan kode room</li><li>Guru membuat ujian dan soal</li><li>Siswa memasukkan kode ujian lalu mengerjakan</li></ol>
      <p><a className="unduh" href="https://safeexambrowser.org/" target="_blank" rel="noreferrer">Unduh Safe Exam Browser</a></p></section>
    <section className="info" id="bantuan"><h2>Bantuan</h2>
      {BANTUAN.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
    <p className="kaki">INT Exam Test · Ujian Online Aman, Fair, dan Terpercaya</p>
  </>);
}
