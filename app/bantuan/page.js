'use client';
import Dash from '../../components/Dash';
export default function Page() {
  return (<Dash page="help"><h2>Bantuan</h2>
    <div className="card"><b>Guru dan admin</b><p>Buat room di Home, bagikan kode room, buka room, buat ujian, lalu tambahkan soal.</p></div>
    <div className="card"><b>Siswa</b><p>Gabung dengan kode room di Home, buka menu Ujian, lalu masukkan kode ujian dari guru.</p></div>
  </Dash>);
}
