-- Storage RLS for client-documents bucket (private).
-- Clients: read/write only under folder {auth.uid()}/...
-- Staff/admin: read/write all objects in bucket.

insert into storage.buckets (id, name, public)
values ('client-documents', 'client-documents', false)
on conflict (id) do update set public = false;

create policy "client_documents: client read own folder"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'client-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "client_documents: client insert own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'client-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "client_documents: client update own folder"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'client-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'client-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "client_documents: client delete own folder"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'client-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "client_documents: staff read all"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'client-documents'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('staff', 'admin')
    )
  );

create policy "client_documents: staff insert all"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'client-documents'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('staff', 'admin')
    )
  );

create policy "client_documents: staff update all"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'client-documents'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('staff', 'admin')
    )
  )
  with check (
    bucket_id = 'client-documents'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('staff', 'admin')
    )
  );

create policy "client_documents: staff delete all"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'client-documents'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('staff', 'admin')
    )
  );
