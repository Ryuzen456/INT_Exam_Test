'use client';
import { useCallback, useEffect, useState } from 'react';
import { db, run, values, urlGambar } from '../lib/db';

const CSS = `
.kj{position:fixed;inset:0;z-index:50;background:#fff;display:flex;flex-direction:column}
.kj header{background:#20304e;color:#fff;display:flex;justify-content:space-between;align-items:center;gap:16px;padding:14px 24px;font-size:22px}
.kj header span{display:flex;align-items:center;gap:12px}.kj header img{width:70px}
.kj .jam{background:#fff;color:#000;border-radius:12px;padding:10px 24px}
.kj .keluar{background:none;border:2px solid #ff3b3b;color:#ff3b3b;border-radius:10px;padding:8px 14px;font:inherit;cursor:pointer}
.kj .isi{flex:1;min-height:0;display:grid;grid-template-columns:1fr 200px;gap:24px;padding:24px}
.kj .kiri{display:flex;flex-direction:column;gap:18px;min-height:0}
.kj .kartu{flex:1;overflow:auto;border-radius:32px;box-shadow:0 4px 14px #0004;padding:32px 48px}
.kj .bar{display:flex;align-items:center;gap:20px}.kj progress{flex:1;height:18px;accent-color:#29c32f}
.kj label{display:flex;align-items:center;gap:18px;margin:22px 0;font-size:20px;cursor:pointer}.kj input[type=radio],.kj input[type=checkbox]{width:32px;height:32px}.kj .esai{width:100%;min-height:220px;font:inherit;padding:14px;border-radius:12px}
.kj .nav{background:#dbe3fb;border-radius:18px;padding:16px;display:flex;justify-content:flex-end;gap:18px;flex-wrap:wrap}
.kj .nav button{border:0;border-radius:14px;padding:14px 40px;font:inherit;background:#fff;cursor:pointer}.kj .nav .next{background:#29c32f;color:#fff}
.kj .nomor{background:#dbe3fb;border-radius:12px;padding:12px;display:grid;grid-template-columns:1fr 1fr;gap:12px;align-content:start;overflow:auto}
.kj .nomor button{height:54px;border:3px solid transparent;border-radius:10px;background:#fff;font-size:22px;cursor:pointer}
.kj .nomor .terisi{background:#29c32f;color:#fff}.kj .nomor .aktif{border-color:#20304e}
.kj .dialog{position:absolute;inset:0;background:#0009;display:grid;place-items:center}
`;

export default function Kerjakan({ id, title }) {
  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState({});
  const [no, setNo] = useState(0);
  const [left, setLeft] = useState(0);
  const [stop, setStop] = useState('');
  const [exit, setExit] = useState(false);
  const [send, setSend] = useState(false);
  const [warn, setWarn] = useState('');
  const [images, setImages] = useState({});
  const running = exam && !stop;

  async function start(e) {
    const { code } = values(e);
    await document.documentElement.requestFullscreen?.().catch(() => {});
    const url = location.href.split('#')[0];
    const seb = window.SafeExamBrowser?.security;
    if (seb?.updateKeys) await new Promise((ok) => seb.updateKeys(ok));
    const data = await run(db().rpc('start_exam', { e: id, kode: code, url, seb_hash: seb?.configKey ?? '' }));
    if (data) {
      setExam(data); setAnswers(data.answers); setLeft(data.seconds); setStop('');
      const { data: list } = await db().rpc('gambar', { e: id });
      setImages(list ?? {});
    }
  }
  const banned = 'Kamu dibanned dari ujian ini. Hubungi guru.';
  const ban = useCallback(async (why) => { setStop(banned); while ((await db().rpc('ban_self', { e: id, why })).error) await new Promise((ok) => setTimeout(ok, 3000)); }, [id]);
  const finish = useCallback(async () => { if (await run(db().rpc('finish_exam', { e: id }))) setStop('Jawaban terkirim.'); }, [id]);

  useEffect(() => {
    if (!running) return;
    const end = Date.now() + exam.seconds * 1000;
    const clock = setInterval(() => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); setLeft(s); if (!s) { clearInterval(clock); finish(); } }, 1000);
    // ban dari guru terdeteksi tiap 5 detik
    const check = setInterval(async () => { const { data } = await db().rpc('is_banned', { e: id }); if (data) setStop(banned); }, 5000);
    // tombol terlarang dan meninggalkan jendela ujian
    const key = (ev) => {
      const name = ['Meta', 'OS'].includes(ev.key) ? 'tombol Windows' : ev.key === 'F23' ? 'tombol Copilot' : ev.altKey && ev.key === 'Tab' ? 'Alt+Tab' : null;
      if (!name) return;
      ev.preventDefault();
      violate(`Menekan ${name}`);
    };
    let done = false;
    const violate = (why) => { if (done) return; done = true; clearInterval(clock); ban(why); };
    const away = () => violate('Pindah dari jendela ujian');
    const hidden = () => document.hidden && violate('Pindah tab atau meminimalkan jendela');
    const full = () => !document.fullscreenElement && violate('Keluar dari layar penuh');
    window.addEventListener('blur', away);
    document.addEventListener('visibilitychange', hidden);
    document.addEventListener('fullscreenchange', full);
    window.addEventListener('keydown', key, true);
    return () => { clearInterval(clock); clearInterval(check); window.removeEventListener('keydown', key, true); window.removeEventListener('blur', away); document.removeEventListener('visibilitychange', hidden); document.removeEventListener('fullscreenchange', full); };
  }, [running, exam, id, ban, finish]);

  if (!running) return (<form className="card stack" onSubmit={start}>
    {stop && <b>{stop}</b>}
    <p>Buka lewat Safe Exam Browser. Kamu langsung dibanned jika menekan Windows, Copilot, atau Alt+Tab, pindah jendela atau tab, keluar layar penuh, atau menekan Keluar ujian.</p>
    <input name="code" placeholder="Kode ujian" required /><button className="btn">Mulai Ujian</button></form>);

  const q = exam.questions[no];
  const total = exam.questions.length;
  const jam = [left / 3600, (left % 3600) / 60, left % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':');
  function save(qid, value) {
    db().rpc('save_answer', { e: id, q: qid, pick: value }).then(({ error }) => setWarn(error ? 'Jawaban belum tersimpan, coba isi ulang.' : ''));
  }
  function pick(value) { setAnswers((old) => ({ ...old, [q.id]: value })); save(q.id, value); }
  function toggle(n) {
    const old = answers[q.id] ?? [];
    pick(old.includes(n) ? old.filter((x) => x !== n) : [...old, n]);
  }
  const terisi = (qid) => String(answers[qid] ?? '') !== '';

  return (<div className="kj"><style>{CSS}</style>
    <header><span><img src="/assets/images/logo.png" alt="" />Exam Test</span><b>{title}</b>
      <span><span className="jam">{jam}</span><button className="keluar" onClick={() => setExit(true)}>Keluar ujian</button></span></header>
    <div className="isi">
      <div className="kiri">
        <div className="kartu">{q ? <>
          <div className="bar"><span>Soal {no + 1} dari {total}</span><progress value={no + 1} max={total} /></div>
          {warn && <b>{warn}</b>}<h3>{no + 1}. {q.body}</h3>
          {images[q.id] && <img src={urlGambar(images[q.id])} alt={`Gambar soal ${no + 1}`} style={{ maxWidth: '100%', maxHeight: 360 }} />}
          {q.type === 'kompleks' && <p><b className="tag">Ganda Kompleks</b> Pilih semua jawaban yang benar.</p>}
          {q.type === 'esai' ? <textarea key={q.id} className="esai" maxLength={5000} placeholder="Tulis jawabanmu" value={answers[q.id] ?? ''} onChange={(e) => pick(e.target.value)} />
            : q.options.map((o, n) => <label key={o.id}>{q.type === 'kompleks'
              ? <input type="checkbox" checked={(answers[q.id] ?? []).includes(o.id)} onChange={() => toggle(o.id)} />
              : <input type="radio" name={q.id} checked={answers[q.id] === o.id} onChange={() => pick(o.id)} />}{String.fromCharCode(65 + n)}. {o.text}</label>)}
        </> : <p>Belum ada soal.</p>}</div>
        <div className="nav">
          <button disabled={no === 0} onClick={() => setNo(no - 1)}>Sebelumnya</button>
          {no < total - 1 ? <button className="next" onClick={() => setNo(no + 1)}>Selanjutnya →</button>
            : <button className="next" onClick={() => setSend(true)}>Kirim jawaban</button>}
        </div>
      </div>
      <div className="nomor">{exam.questions.map((s, i) => <button key={s.id} className={`${terisi(s.id) ? 'terisi' : ''} ${i === no ? 'aktif' : ''}`} onClick={() => setNo(i)}>{i + 1}</button>)}</div>
    </div>
    {send && <div className="dialog"><div className="card stack" style={{ background: '#fff' }}><b>Kirim jawaban sekarang?</b>
      <button className="btn" onClick={finish}>Ya, kirim</button><button onClick={() => setSend(false)}>Batal</button></div></div>}
    {exit && <div className="dialog"><form className="card stack" style={{ background: '#fff' }} onSubmit={(e) => { const { why } = values(e); setExit(false); ban(`Keluar ujian: ${why}`); }}>
      <b>Keluar ujian akan membuat kamu dibanned.</b>
      <select name="why"><option>Aplikasi error</option><option>Lainnya</option></select>
      <button className="btn">Ya, keluar</button><button type="button" onClick={() => setExit(false)}>Batal</button></form></div>}
  </div>);
}
