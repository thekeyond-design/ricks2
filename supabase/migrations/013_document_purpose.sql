-- Client-selected purpose for each uploaded document (portal + staff visibility).
-- Keep in sync with web/supabase/migrations/021_document_purpose.sql

alter table documents
  add column if not exists document_purpose text not null default 'tax';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'documents_document_purpose_check'
  ) then
    alter table documents
      add constraint documents_document_purpose_check
      check (document_purpose in ('general', 'tax', 'bookkeeping', 'advisory'));
  end if;
end
$$;

create index if not exists documents_client_purpose_idx
  on documents(client_id, document_purpose);
