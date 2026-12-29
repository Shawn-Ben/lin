-- The hourly reminder call gave up after 5 seconds, but the function can need longer to wake up. Now it waits up to a minute.
-- Same job name, so this replaces the old job.
do $$
begin
  if exists (select 1 from pg_catalog.pg_extension where extname = 'pg_cron') and exists (select 1 from pg_catalog.pg_extension where extname = 'pg_net') then
    perform cron.schedule('saturday-reminder', '0 * * * *',
      $job$ select net.http_post(url := k.url, headers := '{"Content-Type": "application/json"}'::jsonb, body := '{"want": "send"}'::jsonb, timeout_milliseconds := 60000) from public.push_key k $job$);
  end if;
end
$$;
