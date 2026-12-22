
package com.library.management.service.impl;

import com.library.management.entity.User;
import com.library.management.entity.Member;
import com.library.management.dto.request.UserRequest;
import com.library.management.dto.response.UserResponse;
import com.library.management.dto.response.UserSummaryResponse;
import com.library.management.enums.MemberStatus;
import com.library.management.enums.Role;
import com.library.management.repository.MemberRepository;
import com.library.management.repository.UserRepository;
import com.library.management.service.UserService;
import com.library.management.service.StaffActivityService;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.ArrayList;
import java.util.Objects;

@Service
@Transactional
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final MemberRepository memberRepository;
    private final PasswordEncoder passwordEncoder;
    private final StaffActivityService staffActivityService;

    public UserServiceImpl(
            UserRepository userRepository,
            MemberRepository memberRepository,
            PasswordEncoder passwordEncoder,
            StaffActivityService staffActivityService) {

        this.userRepository = userRepository;
        this.memberRepository = memberRepository;
        this.passwordEncoder = passwordEncoder;
        this.staffActivityService = staffActivityService;
    }

    @Override
    public User createUser(
            String fullName,
            String email,
            String rawPassword,
            Role role) {

        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException(
                "Email already exists."
            );
        }

        User user = new User();

        user.setFullName(fullName);
        user.setEmail(email);

        user.setPassword(
            passwordEncoder.encode(rawPassword)
        );

        user.setRole(role);
        user.setEnabled(true);

        LocalDateTime now = LocalDateTime.now();

        user.setCreatedAt(now);
        user.setUpdatedAt(now);

        return userRepository.save(user);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<User> findByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean existsByEmail(String email) {
        return userRepository.existsByEmail(email);
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserResponse> searchUsers(
            String keyword,
            Role role,
            Boolean enabled) {

        String normalizedKeyword = keyword == null || keyword.trim().isEmpty()
            ? null
            : keyword.trim();

        return userRepository.searchUsers(normalizedKeyword, role, enabled)
            .stream()
            .map(this::toResponse)
            .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getUserById(Long id) {
        return toResponse(findUserById(id));
    }

    @Override
    public UserResponse createManagedUser(UserRequest request) {
        if (request.getRole() == Role.ADMIN) {
            throw new IllegalArgumentException(
                "Administrators cannot be created through this form."
            );
        }
        if (request.getPassword() == null ||
                request.getPassword().length() < 6) {
            throw new IllegalArgumentException(
                "Password must be at least 6 characters."
            );
        }

        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email already exists.");
        }

        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole());
        user.setEnabled(request.isEnabled());

        LocalDateTime now = LocalDateTime.now();
        user.setCreatedAt(now);
        user.setUpdatedAt(now);

        User savedUser = userRepository.save(user);
        ensureMemberProfile(savedUser);
        staffActivityService.record(
                "USER_CREATED",
                "USER",
                savedUser.getId(),
                "Created " + savedUser.getRole() + " account " + savedUser.getEmail() + "."
        );
        return toResponse(savedUser);
    }

    @Override
    public UserResponse updateManagedUser(
            Long id,
            UserRequest request,
            String currentEmail) {

        User user = findUserById(id);
        boolean isCurrentUser =
            user.getEmail().equalsIgnoreCase(currentEmail);
        List<String> changedFields = new ArrayList<>();

        if (isCurrentUser && user.getRole() != request.getRole()) {
            throw new IllegalArgumentException(
                "You cannot change your own role."
            );
        }

        String email = request.getEmail().trim().toLowerCase();
        String fullName = request.getFullName().trim();
        if (!Objects.equals(user.getFullName(), fullName)) changedFields.add("name");
        if (!Objects.equals(user.getEmail(), email)) changedFields.add("email");
        if (user.getRole() != request.getRole()) changedFields.add("role");
        if (user.isEnabled() != request.isEnabled()) changedFields.add("status");
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            changedFields.add("password");
        }
        if (userRepository.existsByEmailAndIdNot(email, id)) {
            throw new IllegalArgumentException("Email already exists.");
        }

        user.setFullName(fullName);
        user.setEmail(email);
        user.setRole(request.getRole());
        user.setEnabled(request.isEnabled());

        if (request.getPassword() != null &&
                !request.getPassword().isBlank()) {
            if (request.getPassword().length() < 6) {
                throw new IllegalArgumentException(
                    "Password must be at least 6 characters."
                );
            }
            user.setPassword(
                passwordEncoder.encode(request.getPassword())
            );
        }

        user.setUpdatedAt(LocalDateTime.now());
        User savedUser = userRepository.save(user);
        ensureMemberProfile(savedUser);
        if (!changedFields.isEmpty()) {
            staffActivityService.record(
                    "USER_UPDATED",
                    "USER",
                    savedUser.getId(),
                    "Updated account " + savedUser.getEmail()
                            + "; changed fields: " + String.join(", ", changedFields) + "."
            );
        }
        return toResponse(savedUser);
    }

    @Override
    public UserResponse setUserEnabled(
            Long id,
            boolean enabled,
            String currentEmail) {

        User user = findUserById(id);
        if (!enabled && user.getEmail().equalsIgnoreCase(currentEmail)) {
            throw new IllegalArgumentException(
                "You cannot disable your own account."
            );
        }

        if (user.isEnabled() == enabled) {
            return toResponse(user);
        }

        user.setEnabled(enabled);
        user.setUpdatedAt(LocalDateTime.now());
        User savedUser = userRepository.save(user);
        staffActivityService.record(
                enabled ? "USER_ENABLED" : "USER_DISABLED",
                "USER",
                savedUser.getId(),
                (enabled ? "Enabled" : "Disabled") + " account " + savedUser.getEmail() + "."
        );
        return toResponse(savedUser);
    }

    @Override
    @Transactional(readOnly = true)
    public UserSummaryResponse getUserSummary() {
        UserSummaryResponse summary = new UserSummaryResponse();
        summary.setTotalUsers(userRepository.count());
        summary.setAdmins(userRepository.countByRole(Role.ADMIN));
        summary.setLibrarians(userRepository.countByRole(Role.LIBRARIAN));
        summary.setMembers(userRepository.countByRole(Role.MEMBER));
        summary.setActiveLibrarians(userRepository.countByRoleAndEnabled(Role.LIBRARIAN, true));
        summary.setInactiveLibrarians(userRepository.countByRoleAndEnabled(Role.LIBRARIAN, false));
        return summary;
    }

    private User findUserById(Long id) {
        return userRepository.findById(id)
            .orElseThrow(() ->
                new IllegalArgumentException("User not found.")
            );
    }

    private void ensureMemberProfile(User user) {
        if (user.getRole() != Role.MEMBER ||
                memberRepository.findByUserId(user.getId()).isPresent()) {
            return;
        }

        Member member = new Member();
        member.setMemberCode(generateMemberCode());
        member.setUser(user);
        member.setMembershipDate(LocalDate.now());
        member.setStatus(MemberStatus.ACTIVE);

        LocalDateTime now = LocalDateTime.now();
        member.setCreatedAt(now);
        member.setUpdatedAt(now);
        memberRepository.save(member);
    }

    private String generateMemberCode() {
        String memberCode;
        do {
            memberCode = "MEM-" +
                UUID.randomUUID().toString().substring(0, 8).toUpperCase();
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
