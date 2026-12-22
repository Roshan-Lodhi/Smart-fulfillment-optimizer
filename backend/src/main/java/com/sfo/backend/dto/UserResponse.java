package com.sfo.backend.dto;

import com.sfo.backend.model.Role;
import com.sfo.backend.model.User;
import com.sfo.backend.model.UserStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserResponse {
    private String id;
    private String name;
    private String email;
    private Role role;
    private UserStatus status;
    private String assignedHub;
    private Instant createdAt;

    public static UserResponse from(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole())
                .status(user.getStatus())
                .assignedHub(user.getAssignedHub())
                .createdAt(user.getCreatedAt())
                .build();
    }
}
