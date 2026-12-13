package com.library.management.controller;

import com.library.management.dto.request.UserRequest;
import com.library.management.dto.response.UserResponse;
import com.library.management.entity.User;
import com.library.management.entity.Member;
import com.library.management.enums.MemberStatus;
import com.library.management.enums.Role;
import com.library.management.repository.MemberRepository;
import com.library.management.repository.UserRepository;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMIN')")
@Transactional
public class UserController {

    private final UserRepository userRepository;
    private final MemberRepository memberRepository;
    private final PasswordEncoder passwordEncoder;

    public UserController(
            UserRepository userRepository,
            MemberRepository memberRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.memberRepository = memberRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping
    public ResponseEntity<List<UserResponse>> getAllUsers() {
        return ResponseEntity.ok(
                userRepository.findAll().stream().map(this::toResponse).toList()
        );
    }

    @PostMapping
    public ResponseEntity<UserResponse> createUser(@Valid @RequestBody UserRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email already exists.");
        }
        if (request.getPassword() == null || request.getPassword().length() < 6) {
            throw new IllegalArgumentException("Password must be at least 6 characters.");
        }

        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole());
        user.setEnabled(request.isEnabled());
        user.setCreatedAt(LocalDateTime.now());
        user.setUpdatedAt(LocalDateTime.now());

        User savedUser = userRepository.save(user);
        ensureMemberProfile(savedUser);
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(savedUser));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UserRequest request) {

        User user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));
        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailAndIdNot(email, id)) {
            throw new IllegalArgumentException("Email already exists.");
        }

        user.setFullName(request.getFullName().trim());
        user.setEmail(email);
        user.setRole(request.getRole() == null ? Role.MEMBER : request.getRole());
        user.setEnabled(request.isEnabled());
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            if (request.getPassword().length() < 6) {
                throw new IllegalArgumentException("Password must be at least 6 characters.");
            }
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        user.setUpdatedAt(LocalDateTime.now());

        User savedUser = userRepository.save(user);
        ensureMemberProfile(savedUser);
        return ResponseEntity.ok(toResponse(savedUser));
    }

    private void ensureMemberProfile(User user) {
        if (user.getRole() != Role.MEMBER || memberRepository.findByUserId(user.getId()).isPresent()) {
            return;
        }

        Member member = new Member();
        member.setMemberCode(generateMemberCode());
        member.setUser(user);
        member.setMembershipDate(LocalDate.now());
        member.setStatus(MemberStatus.ACTIVE);
        member.setCreatedAt(LocalDateTime.now());
        member.setUpdatedAt(LocalDateTime.now());
        memberRepository.save(member);
    }

    private String generateMemberCode() {
        String memberCode;
        do {
            memberCode = "MEM-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        } while (memberRepository.existsByMemberCode(memberCode));
        return memberCode;
    }

    private UserResponse toResponse(User user) {
        UserResponse response = new UserResponse();
        response.setId(user.getId());
        response.setFullName(user.getFullName());
        response.setEmail(user.getEmail());
        response.setRole(user.getRole());
        response.setEnabled(user.isEnabled());
        response.setCreatedAt(user.getCreatedAt());
        return response;
    }
}
