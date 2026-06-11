drop policy if exists internal_chat_storage_select_members on storage.objects;
create policy internal_chat_storage_select_members on storage.objects
  for select using (
    bucket_id = 'internal-chat'
    and split_part(name, '/', 1)::uuid = app.current_tenant_id()
    and app.can_view_internal_conversation(split_part(name, '/', 2)::uuid)
  );

drop policy if exists internal_chat_storage_insert_members on storage.objects;
create policy internal_chat_storage_insert_members on storage.objects
  for insert with check (
    bucket_id = 'internal-chat'
    and split_part(name, '/', 1)::uuid = app.current_tenant_id()
    and app.can_send_internal_message(split_part(name, '/', 2)::uuid)
    and name not like '%..%'
    and name not like '%\%'
  );

drop policy if exists internal_chat_storage_update_owner on storage.objects;
create policy internal_chat_storage_update_owner on storage.objects
  for update using (
    bucket_id = 'internal-chat'
    and split_part(name, '/', 1)::uuid = app.current_tenant_id()
    and owner = auth.uid()
    and app.can_send_internal_message(split_part(name, '/', 2)::uuid)
  )
  with check (
    bucket_id = 'internal-chat'
    and split_part(name, '/', 1)::uuid = app.current_tenant_id()
    and owner = auth.uid()
    and app.can_send_internal_message(split_part(name, '/', 2)::uuid)
  );

drop policy if exists internal_chat_storage_delete_owner_or_moderator on storage.objects;
create policy internal_chat_storage_delete_owner_or_moderator on storage.objects
  for delete using (
    bucket_id = 'internal-chat'
    and split_part(name, '/', 1)::uuid = app.current_tenant_id()
    and (
      owner = auth.uid()
      or app.has_permission('chat.moderate')
      or app.has_permission('chat.delete_any')
    )
    and app.can_view_internal_conversation(split_part(name, '/', 2)::uuid)
  );
