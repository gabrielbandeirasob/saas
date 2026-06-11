do $$
declare
  demo_user_id uuid := '50000000-0000-0000-0000-000000000001';
  demo_tenant_id uuid := '20000000-0000-0000-0000-000000000001';
  demo_role_id uuid := '30000000-0000-0000-0000-000000000001';
begin
  delete from auth.identities
  where user_id = demo_user_id
     or (provider = 'email' and provider_id = 'admin@demo.local');

  if exists (select 1 from auth.users where id = demo_user_id) then
    update auth.users
    set
      aud = 'authenticated',
      role = 'authenticated',
      email = 'admin@demo.local',
      encrypted_password = crypt('DevOnly!12345', gen_salt('bf')),
      email_confirmed_at = now(),
      confirmation_token = '',
      recovery_token = '',
      email_change_token_new = '',
      email_change = '',
      raw_app_meta_data = '{"provider":"email","providers":["email"]}'::jsonb,
      raw_user_meta_data = '{"full_name":"Admin Demo"}'::jsonb,
      updated_at = now()
    where id = demo_user_id;
  else
    insert into auth.users (
      id,
      instance_id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      confirmation_token,
      recovery_token,
      email_change_token_new,
      email_change,
      created_at,
      updated_at,
      raw_app_meta_data,
      raw_user_meta_data
    )
    values (
      demo_user_id,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'admin@demo.local',
      crypt('DevOnly!12345', gen_salt('bf')),
      now(),
      '',
      '',
      '',
      '',
      now(),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Admin Demo"}'::jsonb
    );
  end if;

  insert into auth.identities (
    id,
    user_id,
    identity_data,
    provider,
    provider_id,
    last_sign_in_at,
    created_at,
    updated_at
  )
  values (
    demo_user_id,
    demo_user_id,
    jsonb_build_object('sub', demo_user_id::text, 'email', 'admin@demo.local', 'email_verified', true),
    'email',
    'admin@demo.local',
    now(),
    now(),
    now()
  );

  insert into public.profiles (id, tenant_id, full_name, email, status)
  values (demo_user_id, demo_tenant_id, 'Admin Demo', 'admin@demo.local', 'active')
  on conflict (id) do update
  set
    tenant_id = excluded.tenant_id,
    full_name = excluded.full_name,
    email = excluded.email,
    status = 'active',
    updated_at = now();

  insert into public.user_roles (tenant_id, user_id, role_id)
  values (demo_tenant_id, demo_user_id, demo_role_id)
  on conflict do nothing;
end $$;
