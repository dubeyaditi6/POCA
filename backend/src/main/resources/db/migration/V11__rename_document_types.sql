UPDATE medical_documents SET document_type = 'PATHOLOGY_REPORT' WHERE document_type = 'PATHOLOGY';
UPDATE medical_documents SET document_type = 'DOCTORS_NOTE' WHERE document_type = 'CLINICAL_NOTE';
UPDATE medical_documents SET document_type = 'ROUTINE_LAB_WORK' WHERE document_type = 'LAB_RESULT';
