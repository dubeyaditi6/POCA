package com.poca.document

import com.poca.common.NotFoundException
import com.poca.patient.PatientProfileService
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

@Service
class PatientPortalConnectionService(
    private val portalConnectionRepository: PatientPortalConnectionRepository,
    private val patientProfileService: PatientProfileService,
) {
    fun list(email: String): List<PortalConnectionResponse> {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        return portalConnectionRepository.findByPatientProfileIdOrderByPortalNameAsc(profileId).map { toResponse(it) }
    }

    fun get(
        email: String,
        id: UUID,
    ): PortalConnectionResponse = toResponse(findOwned(email, id))

    @Transactional
    fun create(
        email: String,
        request: PortalConnectionRequest,
    ): PortalConnectionResponse {
        val profileId = patientProfileService.profileIdForUserEmail(email)

        val connection =
            portalConnectionRepository.save(
                PatientPortalConnection(
                    patientProfileId = profileId,
                    portalName = request.portalName.trim(),
                    portalUrl = request.portalUrl.trim(),
                    uploadUrl = request.uploadUrl?.trim()?.takeIf { it.isNotEmpty() },
                    description = request.description?.trim()?.takeIf { it.isNotEmpty() },
                    notes = request.notes?.trim()?.takeIf { it.isNotEmpty() },
                ),
            )

        return toResponse(connection)
    }

    @Transactional
    fun update(
        email: String,
        id: UUID,
        request: PortalConnectionRequest,
    ): PortalConnectionResponse {
        val connection = findOwned(email, id)

        connection.portalName = request.portalName.trim()
        connection.portalUrl = request.portalUrl.trim()
        connection.uploadUrl = request.uploadUrl?.trim()?.takeIf { it.isNotEmpty() }
        connection.description = request.description?.trim()?.takeIf { it.isNotEmpty() }
        connection.notes = request.notes?.trim()?.takeIf { it.isNotEmpty() }

        return toResponse(portalConnectionRepository.save(connection))
    }

    @Transactional
    fun delete(
        email: String,
        id: UUID,
    ) {
        portalConnectionRepository.delete(findOwned(email, id))
    }

    private fun findOwned(
        email: String,
        id: UUID,
    ): PatientPortalConnection {
        val profileId = patientProfileService.profileIdForUserEmail(email)
        return portalConnectionRepository.findByIdAndPatientProfileId(id, profileId)
            ?: throw NotFoundException("Portal connection not found")
    }

    private fun toResponse(connection: PatientPortalConnection): PortalConnectionResponse =
        PortalConnectionResponse(
            id = connection.id.toString(),
            portalName = connection.portalName,
            portalUrl = connection.portalUrl,
            uploadUrl = connection.uploadUrl,
            description = connection.description,
            notes = connection.notes,
            createdAt = connection.createdAt.toString(),
            updatedAt = connection.updatedAt.toString(),
        )
}

data class PortalConnectionRequest(
    @field:NotBlank(message = "Portal name is required")
    @field:Size(max = 255, message = "Portal name must be at most 255 characters")
    val portalName: String,
    @field:NotBlank(message = "Portal URL is required")
    @field:Size(max = 2048, message = "Portal URL must be at most 2048 characters")
    val portalUrl: String,
    @field:Size(max = 2048, message = "Upload URL must be at most 2048 characters")
    val uploadUrl: String? = null,
    val description: String? = null,
    val notes: String? = null,
)

data class PortalConnectionResponse(
    val id: String,
    val portalName: String,
    val portalUrl: String,
    val uploadUrl: String?,
    val description: String?,
    val notes: String?,
    val createdAt: String,
    val updatedAt: String,
)
