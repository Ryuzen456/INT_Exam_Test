'use client';
import { useCallback, useEffect, useState } from 'react';
import { db, run, values, urlGambar } from '../lib/db';

const HURUF = ['A', 'B', 'C', 'D'];
const LABEL = { pg: 'Pilihan ganda', kompleks: 'Ganda Kompleks', bs: 'Benar/salah', esai: 'Esai' };

export default function Guru({ id }) {
  const [d, setD] = useState({ code: '', penalty: 'kurang', questions: [], results: [] });
  const [type, setType] = useState('pg');
  const [nilai, setNilai] = useState(null);
  const load = useCallback(async () => {
    const [code, x, questions, results] = await Promise.all([run(db().rpc('exam_code', { e: id })),
      run(db().from('exams').select('penalty').eq('id', id).single()),
      run(db().from('questions').select().eq('exam_id', id)), run(db().rpc('results', { e: id }))]);
    if (x && questions && results) setD({ code, penalty: x.penalty, questions, results });
  }, [id]);
  useEffect(() => { load(); }, [load]);

  async function add(e) {
    const form = e.currentTarget, f = values(e);
    let options = [], correct_set = [];
    if (type === 'bs') { options = ['Benar', 'Salah']; correct_set = [Number(f.bs)]; }
    if (type === 'pg') {
      HURUF.forEach((h, i) => {
        const text = f[h].trim();
        if (!text) return;
        if (f[`k${h}`]) correct_set.push(options.length);
        options.push(text);
      });
      if (options.length < 2 || correct_set.length < 1 || correct_set.length > 3) return alert('Isi minimal 2 pilihan dan centang 1 sampai 3 kunci.');
    }
    let image = null;
    if (f.gambar?.size) {
      if (f.gambar.size > 2 * 1024 * 1024) return alert('Ukuran gambar maksimal 2 MB.');
      image = `${id}/${crypto.randomUUID()}.${f.gambar.type.split('/')[1]}`;
      if (!await run(db().storage.from('soal').upload(image, f.gambar))) return;
    }
    if (await run(db().from('questions').insert({ exam_id: id, type, body: f.body, options, correct_set, image }))) { form.reset(); load(); }
  }
  async function remove(q) { await run(db().from('questions').delete().eq('id', q)); load(); }
  async function setBan(siswa, ban) {
    const why = ban ? prompt('Alasan ban:', 'Kecurangan') : 'Dibuka kembali';
    if (why && await run(db().rpc('set_ban', { e: id, siswa, ban, why }))) load();
  }
  async function openEssay(r) {
    const list = await run(db().rpc('essays', { e: id, siswa: r.user_id }));
    if (list) setNilai({ siswa: r.user_id, name: r.name, list });
  }
  async function grade(e, q) {
    const { n } = values(e);
    if (await run(db().rpc('grade', { e: id, siswa: nilai.siswa, q, nilai: Number(n) }))) { alert('Nilai tersimpan.'); load(); }
  }

  return (<>
    <p>Kode ujian untuk siswa: <b>{d.code}</b></p>
    <label>Jika salah pilih di ganda kompleks: <select value={d.penalty} onChange={async (e) => { await run(db().rpc('set_penalty', { e: id, p: e.target.value })); load(); }}>
      <option value="kurang">Dikurangi per pilihan salah</option><option value="nol">Langsung nol</option></select></label>
    <form className="card stack" onSubmit={add}><b>Tambah soal</b>
      <select value={type} onChange={(e) => setType(e.target.value)}><option value="pg">Pilihan ganda / ganda kompleks</option><option value="bs">Benar/salah</option><option value="esai">Esai</option></select>
      <textarea name="body" placeholder="Pertanyaan" required />
      <label>Gambar (opsional, maks. 2 MB) <input type="file" name="gambar" accept="image/png,image/jpeg,image/webp,image/gif" /></label>
      {type === 'pg' && HURUF.map((h) => <div key={h} className="row"><input name={h} placeholder={`Pilihan ${h}`} style={{ flex: 1 }} /><label><input type="checkbox" name={`k${h}`} /> Benar</label></div>)}
      {type === 'bs' && <label>Kunci <select name="bs"><option value="0">Benar</option><option value="1">Salah</option></select></label>}
      <button className="btn">Simpan soal</button></form>
    {d.questions.map((q, i) => <div className="card row" key={q.id}><span>{q.image && <img src={urlGambar(q.image)} alt="" style={{ maxWidth: 160, display: 'block' }} />}{i + 1}. {q.body} <span className="tag">{LABEL[q.type]}</span> {q.correct_set.map((k) => q.options[k]).join(', ')}</span><button onClick={() => remove(q.id)}>Hapus</button></div>)}
    <h2>Siswa <button onClick={load}>Muat ulang</button></h2>
    <div className="table"><table><thead><tr><th>Nama</th><th>Status</th><th>Alasan</th><th>Nilai</th><th>Aksi</th></tr></thead>
      <tbody>{d.results.map((r) => <tr key={r.user_id}><td>{r.name}</td><td>{r.status}</td><td>{r.reason}</td><td>{r.score}</td>
        <td><button onClick={() => setBan(r.user_id, r.status !== 'Banned')}>{r.status === 'Banned' ? 'Unban' : 'Ban'}</button> <button onClick={() => openEssay(r)}>Nilai esai</button></td></tr>)}</tbody></table></div>
    {nilai && <section className="card stack"><b>Esai {nilai.name}</b>
      {!nilai.list.length && <p>Tidak ada esai untuk dinilai.</p>}
      {nilai.list.map((x) => <form key={`${nilai.siswa}${x.id}`} className="stack" onSubmit={(e) => grade(e, x.id)}>
        <p>{x.body}</p><blockquote>{x.jawaban || '(tidak dijawab)'}</blockquote>
        <input name="n" type="number" min="0" max="100" defaultValue={x.nilai ?? ''} placeholder="Nilai 0-100" required /><button className="btn">Simpan nilai</button></form>)}
    </section>}
  </>);
}
