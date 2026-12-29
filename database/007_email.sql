revoke select on profiles from anon, authenticated;
grant select (id, name) on profiles to authenticated;
create or replace function member_emails(r uuid) returns table(user_id uuid, email text)
language sql security definer stable set search_path=public as $$
  select p.id, p.email from room_members m join profiles p on p.id=m.user_id where m.room_id=r and my_role(r)='admin' $$;
grant execute on function member_emails(uuid) to authenticated;
