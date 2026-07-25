CREATE TABLE medical_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_profile_id UUID NOT NULL REFERENCES patient_profiles (id) ON DELETE CASCADE,
    specialist_id UUID REFERENCES specialists (id) ON DELETE SET NULL,
    portal_connection_id UUID,
    display_name VARCHAR(255) NOT NULL,
    document_type VARCHAR(50) NOT NULL,
    date_of_service DATE,
    facility VARCHAR(255),
    notes TEXT,
    original_filename VARCHAR(512) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    storage_key VARCHAR(1024) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE medical_document_tags (
    document_id UUID NOT NULL REFERENCES medical_documents (id) ON DELETE CASCADE,
    tag VARCHAR(100) NOT NULL,
    PRIMARY KEY (document_id, tag)
);

CREATE TABLE patient_portal_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_profile_id UUID NOT NULL REFERENCES patient_profiles (id) ON DELETE CASCADE,
    portal_name VARCHAR(255) NOT NULL,
    portal_url VARCHAR(2048) NOT NULL,
    upload_url VARCHAR(2048),
    description TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE medical_documents
    ADD CONSTRAINT fk_medical_documents_portal_connection
    FOREIGN KEY (portal_connection_id) REFERENCES patient_portal_connections (id) ON DELETE SET NULL;

CREATE INDEX idx_medical_documents_patient_profile_id ON medical_documents (patient_profile_id);
CREATE INDEX idx_medical_documents_document_type ON medical_documents (document_type);
CREATE INDEX idx_medical_documents_date_of_service ON medical_documents (date_of_service DESC);
CREATE INDEX idx_medical_document_tags_tag ON medical_document_tags (tag);
CREATE INDEX idx_patient_portal_connections_patient_profile_id ON patient_portal_connections (patient_profile_id);
