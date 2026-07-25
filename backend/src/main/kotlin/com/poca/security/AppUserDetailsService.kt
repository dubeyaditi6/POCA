package com.poca.security

import com.poca.user.UserRepository
import org.springframework.security.core.userdetails.User
import org.springframework.security.core.userdetails.UserDetails
import org.springframework.security.core.userdetails.UserDetailsService
import org.springframework.security.core.userdetails.UsernameNotFoundException
import org.springframework.stereotype.Service

@Service
class AppUserDetailsService(
    private val userRepository: UserRepository,
) : UserDetailsService {
    override fun loadUserByUsername(username: String): UserDetails {
        val user =
            userRepository.findByEmailIgnoreCase(username)
                ?: throw UsernameNotFoundException("User not found")

        return User
            .builder()
            .username(user.email)
            .password(user.passwordHash)
            .authorities("ROLE_USER")
            .build()
    }
}
