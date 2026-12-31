-- Test Mode subscriptions are temporary entitlements created by the existing
-- subscription-manage flow. Keep those rows synchronized with the global
-- Test Mode switch so subscription-based features read one source of truth.
-- Paid provider rows are intentionally untouched.

create or replace function public.sync_test_mode_subscriptions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.test_mode is distinct from new.test_mode then
    if new.test_mode is true then
      -- Re-enable previously selected test plans when Test Mode is switched on.
      update public.subscriptions
         set status = 'active',
             period_start = now(),
             period_end = now() + interval '30 days',
             updated_at = now()
       where provider = 'test_mode'
         and plan <> 'none';
    else
      -- Expire test plans immediately when Test Mode is switched off.
      update public.subscriptions
         set status = 'inactive',
             period_end = now(),
             updated_at = now()
       where provider = 'test_mode'
         and status = 'active';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists platform_settings_sync_test_subscriptions
  on public.platform_settings;

create trigger platform_settings_sync_test_subscriptions
after update of test_mode on public.platform_settings
for each row
execute function public.sync_test_mode_subscriptions();

-- Reconcile existing test rows to the current global switch state on rollout.
do $$
begin
  if exists (
    select 1
      from public.platform_settings
     where id = true
       and test_mode is true
  ) then
    update public.subscriptions
       set status = 'active',
           period_start = now(),
           period_end = now() + interval '30 days',
           updated_at = now()
     where provider = 'test_mode'
       and plan <> 'none';
  else
    update public.subscriptions
       set status = 'inactive',
           period_end = now(),
           updated_at = now()
     where provider = 'test_mode'
       and status = 'active';
  end if;
end;
$$;
