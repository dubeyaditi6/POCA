CREATE TABLE manual_timeline_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_profile_id UUID NOT NULL REFERENCES patient_profiles (id) ON DELETE CASCADE,
    specialist_id UUID REFERENCES specialists (id) ON DELETE SET NULL,
    event_type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    event_date DATE NOT NULL,
    end_date DATE,
    description TEXT,
    location VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_manual_timeline_events_patient_profile_id ON manual_timeline_events (patient_profile_id);
CREATE INDEX idx_manual_timeline_events_event_date ON manual_timeline_events (event_date);
