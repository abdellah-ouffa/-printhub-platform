INSERT INTO security_rate_limits (bucket, window_start, current_hits, previous_hits, expires_at)
VALUES ('ci:runtime-role', now(), 1, 0, now() + interval '1 minute');
INSERT INTO security_form_tokens (token_id, request_key, expires_at)
VALUES ('ci:runtime-role', NULL, now() + interval '1 minute');
DELETE FROM security_rate_limits WHERE bucket = 'ci:runtime-role';
DELETE FROM security_form_tokens WHERE token_id = 'ci:runtime-role';
SELECT count(*) FROM customers;
