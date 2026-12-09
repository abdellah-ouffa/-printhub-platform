INSERT INTO users (name, role, email, salt, hash, login_attempts, lock_until)
VALUES ('Upgrade Admin', 'admin', 'upgrade-admin@ci.printhub.test', 'baseline-salt', 'baseline-hash', 3, now() + interval '1 hour');

INSERT INTO quote_requests (reference, submission_key, name, contact, locale, message, status)
VALUES ('PH-UPGRADE-0001', '00000000-0000-4000-8000-000000000001', 'Client Upgrade', 'client@ci.printhub.test', 'fr', 'Baseline request', 'in-progress');
