package com.sfo.backend.service;

import com.sfo.backend.dto.CreateUserRequest;
import com.sfo.backend.dto.UserResponse;
import com.sfo.backend.exception.DuplicateResourceException;
import com.sfo.backend.exception.ResourceNotFoundException;
import com.sfo.backend.model.Role;
import com.sfo.backend.model.User;
import com.sfo.backend.model.UserStatus;
import com.sfo.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AdminUserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public List<UserResponse> getAllUsers(Role role, String search) {
        String query = search != null ? search.trim().toLowerCase(Locale.ROOT) : "";
        return userRepository.findAll()
                .stream()
                .filter(user -> role == null || user.getRole() == role)
                .filter(user -> query.isEmpty()
                        || matches(user.getName(), query)
                        || matches(user.getEmail(), query)
                        || matches(user.getAssignedHub(), query))
                .map(UserResponse::from)
                .toList();
    }

    private boolean matches(String value, String query) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(query);
    }

    public UserResponse createUser(CreateUserRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("User with email '" + normalizedEmail + "' already exists");
        }

        User user = User.builder()
                .name(request.getName().trim())
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .role(request.getRole())
                .status(request.getStatus() != null ? request.getStatus() : UserStatus.ACTIVE)
                .assignedHub(request.getAssignedHub() != null ? request.getAssignedHub().trim() : "Global / All Hubs")
                .createdAt(Instant.now())
                .build();

        return UserResponse.from(userRepository.save(user));
    }

    public UserResponse updateUserStatus(String id, UserStatus status) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        user.setStatus(status);
        return UserResponse.from(userRepository.save(user));
    }
}
