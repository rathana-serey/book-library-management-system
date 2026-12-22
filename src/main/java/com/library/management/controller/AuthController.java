
package com.library.management.controller;

import com.library.management.dto.request.LoginRequest;
import com.library.management.dto.request.RegisterRequest;
import com.library.management.dto.response.LoginResponse;
import com.library.management.dto.response.MemberResponse;
import com.library.management.entity.User;
import com.library.management.repository.UserRepository;
import com.library.management.security.JwtService;
import com.library.management.service.MemberService;
import com.library.management.service.StaffActivityService;
import com.library.management.enums.Role;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    private final MemberService memberService;
    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final StaffActivityService staffActivityService;

    public AuthController(
            MemberService memberService,
            AuthenticationManager authenticationManager,
            UserRepository userRepository,
            JwtService jwtService,
            StaffActivityService staffActivityService) {

        this.memberService = memberService;
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.jwtService = jwtService;
        this.staffActivityService = staffActivityService;
    }

    @PostMapping("/register")
    public ResponseEntity<MemberResponse> register(
            @Valid @RequestBody RegisterRequest request) {

        MemberResponse response = memberService.registerMember(request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request) {

        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail(),
                        request.getPassword()
                )
        );

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (user.getRole() == Role.ADMIN || user.getRole() == Role.LIBRARIAN) {
            staffActivityService.recordAs(
                    user.getEmail(),
                    user.getRole().name(),
                    "STAFF_LOGIN",
                    "USER",
                    user.getId(),
                    user.getRole() + " " + user.getEmail() + " signed in."
            );
        }

        String token = jwtService.generateToken(user);

        LoginResponse response = new LoginResponse(
                token,
                "Bearer",
                user.getEmail(),
                user.getFullName(),
                user.getRole().name()
        );

        return ResponseEntity.ok(response);
    }
}
