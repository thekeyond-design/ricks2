-- Harden staff roles: signups cannot self-assign admin/staff via raw_user_meta_data,
-- and authenticated users cannot change their own profiles.role through the API.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    'client'::public.user_role
  );
  return new;
end;
$$;

create or replace function public.profiles_prevent_self_role_change()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'update'
     and new.role is distinct from old.role
     and auth.uid() is not null
     and auth.uid() = new.id then
    new.role := old.role;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_prevent_self_role_change on public.profiles;
create trigger profiles_prevent_self_role_change
  before update on public.profiles
  for each row
  execute procedure public.profiles_prevent_self_role_change();
