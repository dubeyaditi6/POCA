CREATE TABLE medical_opinions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_profile_id UUID NOT NULL REFERENCES patient_profiles (id) ON DELETE CASCADE,
    specialist_id UUID REFERENCES specialists (id) ON DELETE SET NULL,
    opinion_label VARCHAR(255) NOT NULL,
    opinion_date DATE NOT NULL,
    organization VARCHAR(255),
    summary TEXT,
    recommended_treatment TEXT,
    supporting_reasoning TEXT,
    risks_concerns TEXT,
    questions_raised TEXT,
    follow_up_actions TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE opinion_linked_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    opinion_id UUID NOT NULL REFERENCES medical_opinions (id) ON DELETE CASCADE,
    document_label VARCHAR(255) NOT NULL,
    document_url VARCHAR(2048),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_medical_opinions_patient_profile_id ON medical_opinions (patient_profile_id);
CREATE INDEX idx_medical_opinions_opinion_date ON medical_opinions (opinion_date DESC);
CREATE INDEX idx_opinion_linked_documents_opinion_id ON opinion_linked_documents (opinion_id);
