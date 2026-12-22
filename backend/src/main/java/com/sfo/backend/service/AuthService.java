package com.sfo.backend.service;

import com.sfo.backend.dto.AuthResponse;
import com.sfo.backend.dto.LoginRequest;
import com.sfo.backend.dto.RefreshTokenRequest;
import com.sfo.backend.dto.RegisterRequest;
import com.sfo.backend.dto.UserResponse;
import com.sfo.backend.exception.AccountSuspendedException;
import com.sfo.backend.exception.DuplicateResourceException;
import com.sfo.backend.exception.ResourceNotFoundException;
import com.sfo.backend.exception.UnauthorizedException;
import com.sfo.backend.model.Role;
import com.sfo.backend.model.User;
import com.sfo.backend.model.UserStatus;
import com.sfo.backend.repository.UserRepository;
import com.sfo.backend.security.JwtService;
import io.jsonwebtoken.JwtException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("An account with email '" + normalizedEmail + "' already exists");
        }

        Role assignedRole = request.getRole() != null ? request.getRole() : Role.CUSTOMER;
        String hub = (request.getAssignedHub() != null && !request.getAssignedHub().isBlank())
                ? request.getAssignedHub().trim()
                : "Mumbai Port";

        User user = User.builder()
                .name(request.getName().trim())
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .role(assignedRole)
                .status(UserStatus.ACTIVE)
                .assignedHub(hub)
                .createdAt(Instant.now())
                .build();

        User saved = userRepository.save(user);
        return buildAuthResponse(saved);
    }

    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(normalizedEmail, request.getPassword())
            );
        } catch (DisabledException | LockedException ex) {
            throw new AccountSuspendedException("Your account is suspended. Contact a Super Admin.");
        }

        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));

        if (user.getStatus() == UserStatus.SUSPENDED) {
            throw new AccountSuspendedException("Your account is suspended. Contact a Super Admin.");
        }

        return buildAuthResponse(user);
    }

    public AuthResponse refresh(RefreshTokenRequest request) {
        String token = request.getRefreshToken().trim();
        try {
            if (!jwtService.isRefreshTokenValid(token)) {
                throw new UnauthorizedException("Refresh token is invalid or expired");
            }
            String email = jwtService.extractEmail(token);
            User user = userRepository.findByEmailIgnoreCase(email)
                    .orElseThrow(() -> new UnauthorizedException("User associated with refresh token no longer exists"));

            if (user.getStatus() == UserStatus.SUSPENDED) {
                throw new AccountSuspendedException("Your account is suspended. Contact a Super Admin.");
            }

            return buildAuthResponse(user);
        } catch (JwtException | IllegalArgumentException ex) {
            throw new UnauthorizedException("Refresh token is invalid or malformed");
        }
    }

    public UserResponse getCurrentUser(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));
        return UserResponse.from(user);
    }

    private AuthResponse buildAuthResponse(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);
        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .expiresInMs(jwtService.getAccessExpirationMs())
                .user(UserResponse.from(user))
                .build();
    }
}
