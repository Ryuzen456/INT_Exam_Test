alter table attempts add column if not exists banned_at timestamptz, add column if not exists reason text;
alter table attempts alter column started_at drop not null;
create table if not exists seb_settings (room_id uuid primary key references rooms on delete cascade, wajib boolean not null default true, config_key text);
create table if not exists activity_logs (id bigint generated always as identity, exam_id uuid references exams on delete cascade, user_id uuid, actor uuid, action text, detail text, at timestamptz default now());
alter table seb_settings enable row level security;  -- tanpa policy: hanya bisa diatur dari SQL Editor
alter table activity_logs enable row level security;

drop function if exists start_exam(uuid, text);
create or replace function start_exam(e uuid, kode text, url text, seb_hash text) returns json language plpgsql security definer set search_path=public as $$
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
  return json_build_object('seconds', floor(extract(epoch from batas-now())), 'answers', a.answers,
    'questions', (select coalesce(json_agg(json_build_object('id',id,'body',body,'options',options) order by md5(id::text||auth.uid()::text)),'[]') from questions where exam_id=e));
end $$;

create or replace function save_answer(e uuid, q uuid, pick int) returns void language sql security definer set search_path=public as $$
  update attempts a set answers = a.answers || jsonb_build_object(q::text,pick) from exams x
  where a.exam_id=e and a.user_id=auth.uid() and x.id=e and not a.done and a.banned_at is null
    and now() < least(x.closes_at, a.started_at+make_interval(mins=>x.minutes))+interval '5 seconds' $$;
create or replace function finish_exam(e uuid) returns void language sql security definer set search_path=public as
$$ update attempts set done=true where exam_id=e and user_id=auth.uid() and banned_at is null $$;
create or replace function is_banned(e uuid) returns boolean language sql security definer stable set search_path=public as
$$ select exists(select 1 from attempts where exam_id=e and user_id=auth.uid() and banned_at is not null) $$;

create or replace function ban_self(e uuid, why text) returns void language plpgsql security definer set search_path=public as $$
begin
  update attempts set banned_at=now(), reason=left(why,200) where exam_id=e and user_id=auth.uid() and not done and banned_at is null;
  if found then insert into activity_logs(exam_id,user_id,actor,action,detail) values (e,auth.uid(),auth.uid(),'banned',left(why,200)); end if;
end $$;

-- ban/unban oleh admin atau guru. Saat unban, waktu selama dibanned dikembalikan (jam tutup tetap).
create or replace function set_ban(e uuid, siswa uuid, ban boolean, why text) returns void language plpgsql security definer set search_path=public as $$
begin
  if not coalesce(is_staff(e),false) then raise exception 'Hanya admin atau guru'; end if;
  if not exists(select 1 from room_members m join exams x on x.room_id=m.room_id where x.id=e and m.user_id=siswa and m.role='student') then raise exception 'Bukan siswa room ini'; end if;
  if ban then
    insert into attempts(exam_id,user_id,started_at,banned_at,reason) values (e,siswa,null,now(),why)
    on conflict (exam_id,user_id) do update set banned_at=coalesce(attempts.banned_at,now()), reason=why;
  else
    update attempts set started_at=started_at+(now()-banned_at), banned_at=null, reason=null where exam_id=e and user_id=siswa and banned_at is not null;
  end if;
  insert into activity_logs(exam_id,user_id,actor,action,detail) values (e,siswa,auth.uid(),case when ban then 'banned' else 'unban' end,why);
end $$;

drop function if exists results(uuid);
create function results(e uuid) returns table(user_id uuid, name text, status text, reason text, score numeric) language sql security definer stable set search_path=public as $$
  select p.id, p.name,
    case when a.banned_at is not null then 'Banned' when a.done then 'Terkirim' when a.started_at is not null then 'Mengerjakan' else 'Belum mulai' end,
    a.reason,
    case when a.started_at is not null then round(100.0*(select count(*) from questions q where q.exam_id=e and (a.answers->>q.id::text)::int=q.correct)
      / greatest((select count(*) from questions where exam_id=e),1),1) end
  from exams x join room_members m on m.room_id=x.room_id and m.role='student' join profiles p on p.id=m.user_id
  left join attempts a on a.exam_id=x.id and a.user_id=m.user_id
  where x.id=e and is_staff(e) order by p.name $$;
grant execute on all functions in schema public to authenticated;
