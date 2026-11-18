-- R-0001 F-0001/F-0003: el registro con contraseña no crea la cuenta hasta verificar el correo.
-- La contraseña y el nombre del registro viajan ligados a su código de verificación.
ALTER TABLE login_codes ADD COLUMN IF NOT EXISTS pending_name TEXT;
ALTER TABLE login_codes ADD COLUMN IF NOT EXISTS pending_password_hash TEXT;
