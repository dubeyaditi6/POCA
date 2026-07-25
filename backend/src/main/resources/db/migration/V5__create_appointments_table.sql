CREATE TYPE appointment_status AS ENUM ('SCHEDULED', 'COMPLETED', 'CANCELLED');

CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_profile_id UUID NOT NULL REFERENCES patient_profiles (id) ON DELETE CASCADE,
    specialist_id UUID REFERENCES specialists (id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    appointment_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME,
    appointment_type VARCHAR(100) NOT NULL,
    location VARCHAR(255),
    status appointment_status NOT NULL DEFAULT 'SCHEDULED',
    preparation_notes TEXT,
    questions_to_ask TEXT,
    appointment_notes TEXT,
    follow_up_instructions TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_appointments_patient_profile_id ON appointments (patient_profile_id);
CREATE INDEX idx_appointments_status ON appointments (status);
CREATE INDEX idx_appointments_date ON appointments (appointment_date, start_time);
