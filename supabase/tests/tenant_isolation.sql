begin;

select plan(3);

select has_function('app', 'current_tenant_id', 'current_tenant_id exists');
select has_function('app', 'has_permission', 'has_permission exists');

select policies_are(
  'public',
  'departments',
  array['departments_all_own'],
  'departments has tenant isolation policy'
);

select * from finish();

rollback;
