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

  IF (SELECT string_agg(reference || ':' || kind, ',' ORDER BY reference) FROM quote_requests
      WHERE reference LIKE 'PH-UPGRADE-%') IS DISTINCT FROM
     'PH-UPGRADE-0001:unclassified,PH-UPGRADE-0002:unclassified,PH-UPGRADE-0003:quote,PH-UPGRADE-0004:quote,PH-UPGRADE-0005:quote' THEN
    RAISE EXCEPTION 'Legacy enquiries were not classified by the migration rule';
  END IF;

  IF EXISTS (
    SELECT 1 FROM notification_events e JOIN quote_requests q ON q.id = e.quote_request_id
    WHERE q.reference LIKE 'PH-UPGRADE-%'
  ) OR EXISTS (SELECT 1 FROM notification_deliveries) THEN
    RAISE EXCEPTION 'Existing enquiries must not be queued for email alerts';
  END IF;

  IF EXISTS (
    SELECT 1 FROM quote_requests
    WHERE reference LIKE 'PH-UPGRADE-%' AND revision IS DISTINCT FROM 0
  ) THEN
    RAISE EXCEPTION 'Existing enquiries must start at revision 0';
  END IF;

  IF EXISTS (
    SELECT 1 FROM quote_requests
    WHERE reference LIKE 'PH-UPGRADE-%' AND (classified_by_id IS NOT NULL OR classified_at IS NOT NULL)
  ) THEN
    RAISE EXCEPTION 'The migration must not claim a staff classification';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM quote_requests
    WHERE reference = 'PH-UPGRADE-0002' AND name = 'Contact Ancien' AND contact = '+212600000002'
      AND locale = 'ar' AND message = 'Question sans détails' AND deadline = 'flexible' AND status = 'new'
  ) OR NOT EXISTS (
    SELECT 1 FROM quote_requests
    WHERE reference = 'PH-UPGRADE-0003' AND dimensions = '500 x A5' AND status = 'quoted'
  ) THEN
    RAISE EXCEPTION 'Legacy enquiry content was not preserved';
  END IF;

  IF EXISTS (
    SELECT 1 FROM quote_requests
    WHERE reference LIKE 'PH-UPGRADE-%' AND (quantity IS NOT NULL OR preferred_date IS NOT NULL)
  ) THEN
    RAISE EXCEPTION 'Existing enquiries must not receive an invented quantity or preferred date';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM quote_requests
    WHERE reference = 'PH-UPGRADE-0005' AND deadline = 'specific' AND dimensions = '200 pièces, A4'
      AND message = 'Pour le 3 mars 2027, 200 pièces' AND preferred_date IS NULL AND quantity IS NULL
  ) THEN
    RAISE EXCEPTION 'A legacy precise deadline must keep its text and no structured date';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM enquiry_artwork a JOIN quote_requests q ON q.id = a.quote_id
    WHERE q.reference = 'PH-UPGRADE-0002' AND a.filename = 'legacy-plan.pdf'
      AND a.mime_type = 'application/pdf' AND a.filesize = 2048
  ) THEN
    RAISE EXCEPTION 'Legacy enquiry attachment was not preserved';
  END IF;
END $$;
