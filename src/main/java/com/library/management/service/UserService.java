
package com.library.management.service;

import com.library.management.entity.User;
import com.library.management.dto.request.UserRequest;
import com.library.management.dto.response.UserResponse;
import com.library.management.dto.response.UserSummaryResponse;
import com.library.management.enums.Role;

import java.util.List;
import java.util.Optional;

public interface UserService {

    User createUser(
        String fullName,
        String email,
        String rawPassword,
        Role role
    );

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    List<UserResponse> searchUsers(String keyword, Role role, Boolean enabled);

    UserResponse getUserById(Long id);

    UserResponse createManagedUser(UserRequest request);

    UserResponse updateManagedUser(
        Long id,
        UserRequest request,
        String currentEmail
    );

    UserResponse setUserEnabled(
        Long id,
        boolean enabled,
        String currentEmail
    );

    UserSummaryResponse getUserSummary();
}
