package com.library.management.controller;

import com.library.management.dto.request.UserRequest;
import com.library.management.dto.request.UserStatusRequest;
import com.library.management.dto.response.UserResponse;
import com.library.management.dto.response.UserSummaryResponse;
import com.library.management.enums.Role;
import com.library.management.service.UserService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<UserResponse>> getUsers(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) Boolean enabled) {

        return ResponseEntity.ok(
            userService.searchUsers(keyword, role, enabled)
        );
    }

    @GetMapping("/summary")
    public ResponseEntity<UserSummaryResponse> getSummary() {
        return ResponseEntity.ok(userService.getUserSummary());
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getUserById(
            @PathVariable Long id) {

        return ResponseEntity.ok(userService.getUserById(id));
    }

    @PostMapping
    public ResponseEntity<UserResponse> createUser(@Valid @RequestBody UserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(userService.createManagedUser(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UserRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
            userService.updateManagedUser(
                id,
                request,
                authentication.getName()
            )
        );
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<UserResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UserStatusRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
            userService.setUserEnabled(
                id,
                request.getEnabled(),
                authentication.getName()
            )
        );
    }
}
