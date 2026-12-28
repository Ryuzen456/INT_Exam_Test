-- Jalankan sekali di Supabase > SQL Editor
create table profiles (id uuid primary key references auth.users on delete cascade, name text not null, email text not null);
create table rooms (id uuid primary key default gen_random_uuid(), name text not null check (length(trim(name))>0), code text unique not null, owner_id uuid not null references profiles);
create table room_members (room_id uuid references rooms on delete cascade, user_id uuid references profiles on delete cascade,
  role text not null default 'student' check (role in ('admin','teacher','student')), primary key (room_id,user_id));

create function new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into profiles values (new.id, coalesce(new.raw_user_meta_data->>'username', new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)), new.email);
  return new;
end $$;
create trigger on_new_user after insert on auth.users for each row execute function new_user();

create function my_role(r uuid) returns text language sql security definer stable set search_path=public as
$$ select role from room_members where room_id=r and user_id=auth.uid() $$;

create function create_room(room_name text) returns text language plpgsql security definer set search_path=public as $$
declare r rooms;
begin
  if auth.uid() is null then raise exception 'Harus login'; end if;
  insert into rooms(name,code,owner_id) values (room_name, upper(substr(md5(gen_random_uuid()::text),1,7)), auth.uid()) returning * into r;
  insert into room_members values (r.id, auth.uid(), 'admin');
  return r.code;
end $$;

create function join_room(room_code text) returns void language plpgsql security definer set search_path=public as $$
declare r uuid;
begin
  if auth.uid() is null then raise exception 'Harus login'; end if;
  select id into r from rooms where code=upper(trim(room_code));
  if r is null then raise exception 'Kode room tidak ditemukan'; end if;
  insert into room_members(room_id,user_id) values (r, auth.uid()) on conflict do nothing;
end $$;

alter table profiles enable row level security;
alter table rooms enable row level security;
alter table room_members enable row level security;
create policy p_read on profiles for select using (id=auth.uid() or exists (select 1 from room_members m where m.user_id=profiles.id and my_role(m.room_id) is not null));
create policy r_read on rooms for select using (my_role(id) is not null);
create policy m_read on room_members for select using (my_role(room_id) is not null);
-- Hanya admin yang mengubah/mengeluarkan anggota; pemilik room tidak bisa diubah
create policy m_update on room_members for update using (my_role(room_id)='admin' and user_id<>(select owner_id from rooms where id=room_id));
create policy m_delete on room_members for delete using (my_role(room_id)='admin' and user_id<>(select owner_id from rooms where id=room_id));
