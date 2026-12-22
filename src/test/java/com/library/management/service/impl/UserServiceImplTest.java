package com.library.management.service.impl;

import com.library.management.dto.request.UserRequest;
import com.library.management.entity.User;
import com.library.management.enums.Role;
import com.library.management.repository.MemberRepository;
import com.library.management.repository.UserRepository;
import com.library.management.service.StaffActivityService;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private MemberRepository memberRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private StaffActivityService staffActivityService;

    @InjectMocks
    private UserServiceImpl userService;

    @Test
    void createManagedUserRejectsAdminRole() {
        UserRequest request = requestFor(Role.ADMIN);

        assertThrows(
            IllegalArgumentException.class,
            () -> userService.createManagedUser(request)
        );

        verify(userRepository, never()).save(any());
    }

    @Test
    void setUserEnabledRejectsSelfDisable() {
        User user = new User();
        user.setEmail("admin@library.com");
        user.setRole(Role.ADMIN);

        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        assertThrows(
            IllegalArgumentException.class,
            () -> userService.setUserEnabled(1L, false, "admin@library.com")
        );

        verify(userRepository, never()).save(any());
    }

    private UserRequest requestFor(Role role) {
        UserRequest request = new UserRequest();
        request.setFullName("Test User");
        request.setEmail("test@library.com");
        request.setPassword("secret123");
        request.setRole(role);
        request.setEnabled(true);
        return request;
    }
}
