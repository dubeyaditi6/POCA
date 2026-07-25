package com.poca.patient

import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface PatientProfileRepository : JpaRepository<PatientProfile, UUID> {
    fun findByUserId(userId: UUID): PatientProfile?
}
