INSERT INTO security_rate_limits (bucket, window_start, current_hits, previous_hits, expires_at)
VALUES ('ci:runtime-role', now(), 1, 0, now() + interval '1 minute');
INSERT INTO security_form_tokens (token_id, request_key, expires_at)
VALUES ('ci:runtime-role', NULL, now() + interval '1 minute');
DELETE FROM security_rate_limits WHERE bucket = 'ci:runtime-role';
DELETE FROM security_form_tokens WHERE token_id = 'ci:runtime-role';
SELECT count(*) FROM customers;
INSERT INTO notification_events (event_key, kind, routing) VALUES ('ci:runtime-role', 'quote', 'routed');
INSERT INTO notification_deliveries (event_id, recipient, status)
SELECT id, 'ci@ci.printhub.test', 'queued' FROM notification_events WHERE event_key = 'ci:runtime-role';
UPDATE notification_deliveries SET status = 'cancelled' WHERE recipient = 'ci@ci.printhub.test';
INSERT INTO mail_budget_reservations (reserved_at, purpose) VALUES (now(), 'ci:runtime-role');
DELETE FROM mail_budget_reservations WHERE purpose = 'ci:runtime-role';
INSERT INTO mail_provider_holds (held_from, held_until, reason)
VALUES (now(), now() + interval '1 minute', 'ci:runtime-role');
DELETE FROM mail_provider_holds WHERE reason = 'ci:runtime-role';
INSERT INTO notification_worker_heartbeats (worker_id, mode, started_at, seen_at)
VALUES ('00000000-0000-4000-8000-000000000001', 'catcher', now(), now());
UPDATE notification_worker_heartbeats SET seen_at = now()
WHERE worker_id = '00000000-0000-4000-8000-000000000001';
DELETE FROM notification_worker_heartbeats WHERE worker_id = '00000000-0000-4000-8000-000000000001';
DELETE FROM notification_events WHERE event_key = 'ci:runtime-role';
SELECT pg_advisory_xact_lock(7201516);
