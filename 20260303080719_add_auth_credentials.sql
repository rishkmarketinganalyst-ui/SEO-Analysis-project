BEGIN;

CREATE TABLE IF NOT EXISTS auth_credentials (
    id INTEGER PRIMARY KEY DEFAULT 1,
    username TEXT DEFAULT 'Rish',
    password TEXT DEFAULT 'rish123',
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT one_row_only CHECK (id = 1)
);

-- Insert initial credentials
INSERT INTO auth_credentials (id, username, password) 
VALUES (1, 'Rish', 'rish123') 
ON CONFLICT (id) DO NOTHING;

-- Enable RLS
ALTER TABLE auth_credentials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to auth_credentials" ON auth_credentials FOR ALL USING (true) WITH CHECK (true);

COMMIT;
