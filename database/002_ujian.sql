grant usage on schema public to authenticated;

grant select on profiles, rooms to authenticated;
grant update (name) on profiles to authenticated;

grant select, update, delete on room_members to authenticated;

grant select (id, room_id, title, opens_at, closes_at, minutes) on exams to authenticated;
grant insert on exams to authenticated;

grant select, insert, delete on questions to authenticated;

grant execute on all functions in schema public to authenticated;