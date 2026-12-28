-- Jalankan SATU KALI, sesudah 007
alter table questions add column type text not null default 'pg' check (type in ('pg','kompleks','bs','esai')), add column correct_set int[] not null default '{}';
update questions set correct_set=array[correct], type=case when options=array['Benar','Salah'] then 'bs' else 'pg' end;
alter table questions drop column correct;
alter table exams add column penalty text not null default 'kurang' check (penalty in ('kurang','nol'));
grant select (penalty) on exams to authenticated;
alter table attempts add column essay jsonb not null default '{}';

-- ganda kompleks dideteksi otomatis dari jumlah kunci
create function cek_soal() returns trigger language plpgsql as $$
declare n int := cardinality(new.correct_set);
begin
  if new.type='esai' then return new; end if;
  if n<1 or n>3 or exists(select 1 from unnest(new.correct_set) k where k<0 or k>=cardinality(new.options)) then raise exception 'Kunci jawaban tidak valid (1 sampai 3)'; end if;
  if new.type<>'bs' then new.type := case when n>1 then 'kompleks' else 'pg' end; end if;
  return new;
end $$;
create trigger soal_cek before insert or update on questions for each row execute function cek_soal();

create or replace function start_exam_inner(e uuid, kode text, url text, seb_hash text) returns json language plpgsql security definer set search_path=public as $$
declare x exams; a attempts; s seb_settings; batas timestamptz;
begin
  select * into x from exams where id=e;
  if my_role(x.room_id) is distinct from 'student' then raise exception 'Hanya siswa room ini'; end if;
  select * into s from seb_settings where room_id=x.room_id;
  if coalesce(s.wajib,true) then
    if coalesce(current_setting('request.headers',true)::json->>'user-agent','') not like '%SEB%' then raise exception 'Ujian hanya bisa dibuka lewat Safe Exam Browser'; end if;
    if s.config_key is not null and lower(coalesce(seb_hash,'')) <> encode(sha256(convert_to(url||s.config_key,'UTF8')),'hex') then raise exception 'Konfigurasi SEB tidak sesuai'; end if;
  end if;
  if upper(trim(kode))<>upper(x.code) then raise exception 'Kode ujian salah'; end if;
  if now()<x.opens_at then raise exception 'Ujian ini belum dibuka'; end if;
  insert into attempts(exam_id,user_id) values (e,auth.uid()) on conflict do nothing;
  update attempts set started_at=coalesce(started_at,now()) where exam_id=e and user_id=auth.uid() and banned_at is null;
  select * into a from attempts where exam_id=e and user_id=auth.uid();
  if a.banned_at is not null then raise exception 'Kamu dibanned dari ujian ini. Hubungi guru.'; end if;
  batas := least(x.closes_at, a.started_at + make_interval(mins=>x.minutes));
  if a.done or now()>=batas then raise exception 'Ujian sudah selesai'; end if;
  insert into activity_logs(exam_id,user_id,actor,action) values (e,auth.uid(),auth.uid(),'masuk');
  -- soal dan pilihan diacak per siswa; id pilihan = urutan asli
  return json_build_object('seconds', floor(extract(epoch from batas-now())), 'answers', a.answers, 'questions',
    (select coalesce(json_agg(json_build_object('id',q.id,'body',q.body,'type',q.type,'options',
       (select coalesce(json_agg(json_build_object('id',o.i-1,'text',o.t) order by md5(q.id::text||o.i::text||auth.uid()::text)),'[]') from unnest(q.options) with ordinality o(t,i))
     ) order by md5(q.id::text||auth.uid()::text)),'[]') from questions q where q.exam_id=e));
end $$;

drop function save_answer(uuid,uuid,int);
create function save_answer(e uuid, q uuid, pick jsonb) returns void language sql security definer set search_path=public as $$
  update attempts a set answers = a.answers || jsonb_build_object(q::text,pick) from exams x
  where a.exam_id=e and a.user_id=auth.uid() and x.id=e and not a.done and a.banned_at is null and length(pick::text)<=10000
    and exists(select 1 from questions where id=q and exam_id=e)
    and now() < least(x.closes_at, a.started_at+make_interval(mins=>x.minutes))+interval '5 seconds' $$;

-- nilai 0-100, tiap soal berbobot sama; kosong selama esai belum dinilai
create function skor(e uuid, ans jsonb, es jsonb) returns numeric language sql security definer stable set search_path=public as $$
  with k as (
    select q.type, q.id::text id, cardinality(q.correct_set) n, x.penalty, c.benar, c.salah
    from questions q join exams x on x.id=q.exam_id
    cross join lateral (select count(*) filter (where v::int = any(q.correct_set)) benar, count(*) filter (where not v::int = any(q.correct_set)) salah
      from jsonb_array_elements_text(case when q.type='esai' then '[]' when jsonb_typeof(ans->q.id::text)='array' then ans->q.id::text
        when jsonb_typeof(ans->q.id::text)='number' then jsonb_build_array(ans->q.id::text) else '[]' end) v) c
    where q.exam_id=e)
  select case when bool_or(type='esai' and not es ? id) then null else round(100*avg(case
    when type='esai' then (es->>id)::numeric/100
    when type='kompleks' and penalty='nol' then case when salah>0 then 0 else benar::numeric/n end
    when type='kompleks' then greatest(0,benar-salah)::numeric/n
    else case when benar=1 and salah=0 then 1 else 0 end end),1) end from k $$;

create or replace function results(e uuid) returns table(user_id uuid, name text, status text, reason text, score numeric) language sql security definer stable set search_path=public as $$
  select p.id, p.name, case when a.banned_at is not null then 'Banned' when a.done then 'Terkirim' when a.started_at is not null then 'Mengerjakan' else 'Belum mulai' end,
    a.reason, case when a.started_at is not null then skor(e,a.answers,a.essay) end
  from exams x join room_members m on m.room_id=x.room_id and m.role='student' join profiles p on p.id=m.user_id
  left join attempts a on a.exam_id=x.id and a.user_id=m.user_id where x.id=e and is_staff(e) order by p.name $$;

create function essays(e uuid, siswa uuid) returns table(id uuid, body text, jawaban text, nilai numeric) language sql security definer stable set search_path=public as $$
  select q.id, q.body, a.answers->>q.id::text, (a.essay->>q.id::text)::numeric from questions q join attempts a on a.exam_id=q.exam_id and a.user_id=siswa
  where q.exam_id=e and q.type='esai' and is_staff(e) $$;
create function grade(e uuid, siswa uuid, q uuid, nilai numeric) returns void language plpgsql security definer set search_path=public as $$
begin
  if not coalesce(is_staff(e),false) or nilai<0 or nilai>100 then raise exception 'Tidak diizinkan'; end if;
  update attempts set essay = essay || jsonb_build_object(q::text,nilai) where exam_id=e and user_id=siswa;
  insert into activity_logs(exam_id,user_id,actor,action,detail) values (e,siswa,auth.uid(),'nilai esai',nilai::text);
end $$;
create function set_penalty(e uuid, p text) returns void language sql security definer set search_path=public as
$$ update exams set penalty=p where id=e and is_staff(e) $$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
revoke execute on function start_exam_inner(uuid,text,text,text), tolak(text,text), skor(uuid,jsonb,jsonb) from authenticated;
