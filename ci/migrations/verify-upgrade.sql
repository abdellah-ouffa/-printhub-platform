DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM users
    WHERE email = 'upgrade-admin@ci.printhub.test' AND role = 'admin' AND hash = 'baseline-hash' AND salt = 'baseline-salt'
  ) THEN
    RAISE EXCEPTION 'Baseline staff account was not preserved';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM quote_requests
    WHERE reference = 'PH-UPGRADE-0001' AND status = 'in-progress' AND customer_id IS NULL
      AND submission_key = '00000000-0000-4000-8000-000000000001'
  ) THEN
    RAISE EXCEPTION 'Baseline quote request was not preserved';
  END IF;
END $$;
