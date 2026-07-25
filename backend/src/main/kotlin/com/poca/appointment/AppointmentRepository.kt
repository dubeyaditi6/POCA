package com.poca.appointment

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.time.LocalDate
import java.time.LocalTime
import java.util.UUID

interface AppointmentRepository : JpaRepository<Appointment, UUID> {
    fun findByIdAndPatientProfileId(
        id: UUID,
        patientProfileId: UUID,
    ): Appointment?

    @Query(
        """
        SELECT a FROM Appointment a
        WHERE a.patientProfileId = :patientProfileId
          AND a.status = :status
          AND (a.appointmentDate > :today OR (a.appointmentDate = :today AND a.startTime >= :currentTime))
        ORDER BY a.appointmentDate ASC, a.startTime ASC
        """,
    )
    fun findUpcoming(
        @Param("patientProfileId") patientProfileId: UUID,
        @Param("status") status: AppointmentStatus,
        @Param("today") today: LocalDate,
        @Param("currentTime") currentTime: LocalTime,
    ): List<Appointment>

    fun findByPatientProfileIdAndStatusOrderByAppointmentDateDescStartTimeDesc(
        patientProfileId: UUID,
        status: AppointmentStatus,
    ): List<Appointment>

    fun findByPatientProfileIdOrderByAppointmentDateAscStartTimeAsc(patientProfileId: UUID): List<Appointment>
}
