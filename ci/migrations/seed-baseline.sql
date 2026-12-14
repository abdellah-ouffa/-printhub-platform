INSERT INTO users (name, role, email, salt, hash, login_attempts, lock_until)
VALUES ('Upgrade Admin', 'admin', 'upgrade-admin@ci.printhub.test', 'baseline-salt', 'baseline-hash', 3, now() + interval '1 hour');

INSERT INTO quote_requests (reference, submission_key, name, contact, locale, message, status)
VALUES ('PH-UPGRADE-0001', '00000000-0000-4000-8000-000000000001', 'Client Upgrade', 'client@ci.printhub.test', 'fr', 'Baseline request', 'in-progress');

INSERT INTO quote_requests (reference, submission_key, name, contact, locale, message, deadline, status)
VALUES ('PH-UPGRADE-0002', '00000000-0000-4000-8000-000000000002', 'Contact Ancien', '+212600000002', 'ar', 'Question sans détails', 'flexible', 'new');

INSERT INTO quote_requests (reference, submission_key, name, contact, locale, dimensions, deadline, status)
VALUES ('PH-UPGRADE-0003', '00000000-0000-4000-8000-000000000003', 'Devis Dimensions', 'devis@ci.printhub.test', 'en', '500 x A5', 'flexible', 'quoted');

INSERT INTO quote_requests (reference, submission_key, name, contact, locale, deadline, status)
VALUES ('PH-UPGRADE-0004', '00000000-0000-4000-8000-000000000004', 'Devis Échéance', 'delai@ci.printhub.test', 'fr', 'one-month', 'new');

INSERT INTO quote_requests (reference, submission_key, name, contact, locale, message, dimensions, deadline, status)
VALUES ('PH-UPGRADE-0005', '00000000-0000-4000-8000-000000000005', 'Devis Date Libre', 'date@ci.printhub.test', 'fr', 'Pour le 3 mars 2027, 200 pièces', '200 pièces, A4', 'specific', 'new');

INSERT INTO enquiry_artwork (quote_id, url, filename, mime_type, filesize)
SELECT id, '/api/enquiry-artwork/file/legacy-plan.pdf', 'legacy-plan.pdf', 'application/pdf', 2048
FROM quote_requests WHERE reference = 'PH-UPGRADE-0002';
