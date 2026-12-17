DO $$
DECLARE
  missing text;
BEGIN
  SELECT string_agg(name, ', ') INTO missing
  FROM unnest(ARRAY['customers', 'security_rate_limits', 'security_form_tokens', 'quote_requests', 'users']) AS name
  WHERE to_regclass('public.' || name) IS NULL;
  IF missing IS NOT NULL THEN
    RAISE EXCEPTION 'Missing tables: %', missing;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name IN ('users', 'customers') AND column_name IN ('login_attempts', 'lock_until')
  ) THEN
    RAISE EXCEPTION 'Account lock columns should have been removed';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quote_requests' AND column_name = 'customer_id'
  ) THEN
    RAISE EXCEPTION 'quote_requests.customer_id is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quote_requests' AND column_name = 'kind'
      AND is_nullable = 'NO' AND column_default IS NULL
  ) THEN
    RAISE EXCEPTION 'quote_requests.kind must be required without a default';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'quote_requests' AND column_name = 'revision'
      AND is_nullable = 'NO' AND column_default = '0'
  ) THEN
    RAISE EXCEPTION 'quote_requests.revision must be required with a zero default';
  END IF;

  IF (SELECT string_agg(enumlabel, ',' ORDER BY enumsortorder) FROM pg_enum
      WHERE enumtypid = 'enum_quote_requests_kind'::regtype) IS DISTINCT FROM 'contact,quote,unclassified' THEN
    RAISE EXCEPTION 'Unexpected enquiry kinds';
  END IF;

  IF (SELECT string_agg(column_name || ':' || data_type || ':' || is_nullable || ':' || coalesce(column_default, 'none'), ',' ORDER BY column_name)
      FROM information_schema.columns
      WHERE table_name = 'quote_requests' AND column_name IN ('quantity', 'preferred_date'))
     IS DISTINCT FROM 'preferred_date:character varying:YES:none,quantity:numeric:YES:none' THEN
    RAISE EXCEPTION 'quote_requests.quantity and preferred_date must be optional without defaults';
  END IF;

  SELECT string_agg(name, ', ') INTO missing
  FROM unnest(ARRAY[
    'quote_requests_quantity_whole',
    'quote_requests_preferred_date_calendar',
    'quote_requests_preferred_date_specific',
    'quote_requests_specifications_quote_only'
  ]) AS name
  WHERE NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = name AND conrelid = 'quote_requests'::regclass AND contype = 'c' AND convalidated
  );
  IF missing IS NOT NULL THEN
    RAISE EXCEPTION 'Missing specification constraints: %', missing;
  END IF;

  BEGIN
    INSERT INTO quote_requests (kind, reference, submission_key, name, contact, status, revision, deadline, preferred_date)
    VALUES ('quote', 'PH-VERIFY-NULL-DEADLINE', '00000000-0000-4000-8000-00000000ffff', 'Verify', 'verify@ci.printhub.test', 'new', 0, NULL, '2031-02-03');
    RAISE EXCEPTION 'A preferred date without a precise deadline was accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  SELECT string_agg(t.name || ':' || p.privilege, ', ') INTO missing
  FROM unnest(ARRAY['customers', 'security_rate_limits', 'security_form_tokens', 'notification_settings',
    'notification_events', 'notification_deliveries', 'notification_audit', 'mail_budget_reservations',
    'mail_provider_holds', 'notification_worker_heartbeats']) AS t(name)
  CROSS JOIN unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE']) AS p(privilege)
  WHERE NOT has_table_privilege('printhub_app', 'public.' || t.name, p.privilege);
  IF missing IS NOT NULL THEN
    RAISE EXCEPTION 'Runtime role lacks privileges: %', missing;
  END IF;

  IF EXISTS (
    SELECT 1 FROM notification_settings WHERE enabled IS TRUE
  ) THEN
    RAISE EXCEPTION 'Email alerts must be disabled until an administrator enables them';
  END IF;

  SELECT string_agg(name, ', ') INTO missing
  FROM unnest(ARRAY[
    'notification_deliveries_event_recipient_unique',
    'notification_deliveries_lease_check',
    'notification_events_event_key_key'
  ]) AS name
  WHERE NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = name AND convalidated);
  IF missing IS NOT NULL THEN
    RAISE EXCEPTION 'Missing notification constraints: %', missing;
  END IF;

  BEGIN
    INSERT INTO notification_events (event_key, kind, routing) VALUES ('verify:bad-kind', 'newsletter', 'routed');
    RAISE EXCEPTION 'An unknown notification kind was accepted';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  IF has_table_privilege('printhub_app', 'public.security_rate_limits', 'TRUNCATE') THEN
    RAISE EXCEPTION 'Runtime role should not own or truncate protection tables';
  END IF;
END $$;
