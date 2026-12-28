-- Jalankan SATU KALI
-- pengunjung tanpa login tidak boleh menyentuh apa pun
revoke all on all tables in schema public from anon;
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;

-- admin hanya boleh mengubah kolom role (bukan memindahkan baris ke user/room lain)
revoke update on room_members from authenticated;
grant update (role) on room_members to authenticated;

-- jawaban hanya untuk soal milik ujian itu
create or replace function save_answer(e uuid, q uuid, pick int) returns void language sql security definer set search_path=public as $$
  update attempts a set answers = a.answers || jsonb_build_object(q::text,pick) from exams x
  where a.exam_id=e and a.user_id=auth.uid() and x.id=e and not a.done and a.banned_at is null and pick between 0 and 9
    and exists(select 1 from questions where id=q and exam_id=e)
    and now() < least(x.closes_at, a.started_at+make_interval(mins=>x.minutes))+interval '5 seconds' $$;

-- anti tebak kode: maksimal 10 salah per 10 menit per akun
create table rate_hits (user_id uuid not null, kind text not null, at timestamptz not null default now());
create index on rate_hits (user_id, kind, at);
alter table rate_hits enable row level security;
create function tolak(pesan text, status text) returns json language plpgsql as $$
begin
  perform set_config('response.status', status, true);
  return json_build_object('message', pesan);
end $$;
create function kebanyakan(k text) returns boolean language sql security definer stable set search_path=public as
$$ select count(*)>=10 from rate_hits where user_id=auth.uid() and kind=k and at>now()-interval '10 minutes' $$;

drop function join_room(text);
create function join_room(room_code text) returns json language plpgsql security definer set search_path=public as $$
declare r uuid;
begin
  if auth.uid() is null then raise exception 'Harus login'; end if;
  if kebanyakan('room') then return tolak('Terlalu banyak percobaan. Coba lagi 10 menit lagi.','429'); end if;
  select id into r from rooms where code=upper(trim(room_code));
  if r is null then
    insert into rate_hits(user_id,kind) values (auth.uid(),'room');
    return tolak('Kode room tidak ditemukan','400');
  end if;
  insert into room_members(room_id,user_id) values (r,auth.uid()) on conflict do nothing;
  return null;
end $$;

alter function start_exam(uuid,text,text,text) rename to start_exam_inner;
create function start_exam(e uuid, kode text, url text, seb_hash text) returns json language plpgsql security definer set search_path=public as $$
begin
  if kebanyakan('ujian') then return tolak('Terlalu banyak percobaan. Coba lagi 10 menit lagi.','429'); end if;
  if exists(select 1 from exams where id=e and my_role(room_id)='student' and upper(trim(kode))<>upper(code)) then
    insert into rate_hits(user_id,kind) values (auth.uid(),'ujian');
    return tolak('Kode ujian salah','400');
  end if;
  return start_exam_inner(e,kode,url,seb_hash);
end $$;

-- anti spam room: maksimal 20 room per akun
create function batas_room() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if (select count(*) from rooms where owner_id=new.owner_id)>=20 then raise exception 'Batas 20 room per akun'; end if;
  return new;
end $$;
create trigger rooms_batas before insert on rooms for each row execute function batas_room();

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
revoke execute on function start_exam_inner(uuid,text,text,text), tolak(text,text) from authenticated;
