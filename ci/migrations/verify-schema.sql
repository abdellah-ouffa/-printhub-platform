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

  IF (SELECT string_agg(enumlabel, ',' ORDER BY enumsortorder) FROM pg_enum
      WHERE enumtypid = 'enum_quote_requests_kind'::regtype) IS DISTINCT FROM 'contact,quote,unclassified' THEN
    RAISE EXCEPTION 'Unexpected enquiry kinds';
  END IF;

  SELECT string_agg(t.name || ':' || p.privilege, ', ') INTO missing
  FROM unnest(ARRAY['customers', 'security_rate_limits', 'security_form_tokens']) AS t(name)
  CROSS JOIN unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE']) AS p(privilege)
  WHERE NOT has_table_privilege('printhub_app', 'public.' || t.name, p.privilege);
  IF missing IS NOT NULL THEN
    RAISE EXCEPTION 'Runtime role lacks privileges: %', missing;
  END IF;

  IF has_table_privilege('printhub_app', 'public.security_rate_limits', 'TRUNCATE') THEN
    RAISE EXCEPTION 'Runtime role should not own or truncate protection tables';
  END IF;
END $$;
