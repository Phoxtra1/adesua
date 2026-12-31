-- Test Mode subscriptions are temporary entitlements created by the existing
-- subscription-manage flow. When the global switch is turned OFF, expire only
-- those test subscriptions so all subscription-based features (including
-- Career Center) return to their normal paywall state. Paid provider rows are
-- intentionally untouched.

create or replace function public.deactivate_test_mode_subscriptions_when_disabled()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.test_mode is distinct from new.test_mode and new.test_mode is false then
    update public.subscriptions
       set status = 'inactive',
           period_end = now(),
           updated_at = now()
     where provider = 'test_mode'
       and status = 'active';
  end if;

  return new;
end;
$$;

drop trigger if exists platform_settings_deactivate_test_subscriptions
  on public.platform_settings;

create trigger platform_settings_deactivate_test_subscriptions
after update of test_mode on public.platform_settings
for each row
execute function public.deactivate_test_mode_subscriptions_when_disabled();

-- Repair any test subscriptions left active by earlier Test Mode shutdowns.
do $$
begin
  if exists (
    select 1
      from public.platform_settings
     where id = true
       and test_mode is false
  ) then
    update public.subscriptions
       set status = 'inactive',
           period_end = now(),
           updated_at = now()
     where provider = 'test_mode'
       and status = 'active';
  end if;
end;
$$;
