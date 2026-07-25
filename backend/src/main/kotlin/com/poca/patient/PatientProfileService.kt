package com.poca.patient

import com.poca.common.UnauthorizedException
import com.poca.user.UserRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

@Service
class PatientProfileService(
    private val userRepository: UserRepository,
    private val patientProfileRepository: PatientProfileRepository,
) {
    @Transactional
    fun profileIdForUserEmail(email: String): UUID {
        val user =
            userRepository.findByEmailIgnoreCase(email)
                ?: throw UnauthorizedException("Authentication required")

        return patientProfileRepository.findByUserId(user.id)?.id
            ?: patientProfileRepository.save(PatientProfile(userId = user.id)).id
    }
}
