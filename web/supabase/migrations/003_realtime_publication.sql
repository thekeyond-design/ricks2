-- Enable Supabase Realtime for staff/client notification toasts.
-- If a table is already in the publication, run the failing line manually in SQL editor or skip.

alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.documents;
