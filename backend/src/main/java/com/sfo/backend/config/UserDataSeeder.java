package com.sfo.backend.config;

import com.sfo.backend.model.Role;
import com.sfo.backend.model.User;
import com.sfo.backend.model.UserStatus;
import com.sfo.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;

@Slf4j
@Component
@Order(1)
@RequiredArgsConstructor
public class UserDataSeeder implements CommandLineRunner {

    private static final String DEFAULT_DEMO_PASSWORD = "Password@123";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        List<SeedAccount> demoAccounts = List.of(
                new SeedAccount("Super Admin", "admin@sfo.com", Role.SUPER_ADMIN, "Global / All Hubs"),
                new SeedAccount("Rajesh Kumar", "manager@sfo.com", Role.WAREHOUSE_MANAGER, "Pune West"),
                new SeedAccount("Amit Singh", "driver@sfo.com", Role.DRIVER, "Pune West"),
                new SeedAccount("Priya Mehta", "customer@sfo.com", Role.CUSTOMER, "Mumbai Port")
        );

        int createdCount = 0;
        for (SeedAccount account : demoAccounts) {
            if (!userRepository.existsByEmailIgnoreCase(account.email())) {
                User user = User.builder()
                        .name(account.name())
                        .email(account.email())
                        .passwordHash(passwordEncoder.encode(DEFAULT_DEMO_PASSWORD))
                        .role(account.role())
                        .status(UserStatus.ACTIVE)
                        .assignedHub(account.assignedHub())
                        .createdAt(Instant.now())
                        .build();
                userRepository.save(user);
                createdCount++;
            }
        }

        if (createdCount > 0) {
            log.info("Seeded {} demo user account(s) into MongoDB users collection", createdCount);
        } else {
            log.debug("All {} demo user accounts already exist; skipping seed", demoAccounts.size());
        }
    }

    private record SeedAccount(String name, String email, Role role, String assignedHub) {}
}
