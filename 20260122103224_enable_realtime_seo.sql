BEGIN;

CREATE TABLE IF NOT EXISTS platforms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seo_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    platform_id UUID REFERENCES platforms(id) ON DELETE CASCADE,
    report_date DATE NOT NULL,
    new_ctm INTEGER DEFAULT 0,
    registered INTEGER DEFAULT 0,
    first_top_up INTEGER DEFAULT 0,
    daily_top_up DECIMAL(12, 2) DEFAULT 0,
    raw_text TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE platforms ENABLE ROW LEVEL SECURITY;
ALTER TABLE seo_reports ENABLE ROW LEVEL SECURITY;

-- Create policies (allowing all for now as per starter pattern, can be refined later)
CREATE POLICY "Allow all access to platforms" ON platforms FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to seo_reports" ON seo_reports FOR ALL USING (true) WITH CHECK (true);

COMMIT;
