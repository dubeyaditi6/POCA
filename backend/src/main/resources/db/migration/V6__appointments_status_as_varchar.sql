ALTER TABLE appointments
    ALTER COLUMN status DROP DEFAULT;

ALTER TABLE appointments
    ALTER COLUMN status TYPE VARCHAR(20) USING status::text;

ALTER TABLE appointments
    ALTER COLUMN status SET DEFAULT 'SCHEDULED';

DROP TYPE appointment_status;
