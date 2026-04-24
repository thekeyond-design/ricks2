-- Allow staff/admin to insert audit rows (e.g. document downloads) from authenticated sessions.

create policy "audit_log: staff insert" on audit_log
  for insert
  with check (
    exists (
      select 1 from profiles p
      where p.id = auth.uid() and p.role in ('staff', 'admin')
    )
  );
