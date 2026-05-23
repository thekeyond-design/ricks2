-- Clients may read export artifacts only when linked to an approved agent run for their folder.

create policy "export_artifacts: client read approved own"
  on export_artifacts for select
  to authenticated
  using (
    exists (
      select 1
      from agent_runs ar
      join clients c on c.id = ar.client_id
      where ar.id = export_artifacts.agent_run_id
        and ar.client_id = export_artifacts.client_id
        and ar.status = 'approved'
        and c.profile_id = auth.uid()
    )
  );
