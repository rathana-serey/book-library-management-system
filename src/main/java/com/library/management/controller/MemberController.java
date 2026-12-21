
package com.library.management.controller;

import com.library.management.dto.request.MemberRequest;
import com.library.management.dto.response.MemberResponse;
import com.library.management.service.MemberService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;


import java.util.List;

@RestController
@RequestMapping("/api/members")
@CrossOrigin(origins = "*")
public class MemberController {

    private final MemberService memberService;

    public MemberController(MemberService memberService) {
        this.memberService = memberService;
    }

    // Create member
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<MemberResponse> createMember(
            @RequestBody MemberRequest request) {

        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(memberService.createMember(request));
    }

    // Get all members
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<List<MemberResponse>> getAllMembers() {

        return ResponseEntity.ok(
            memberService.getAllMembers()
        );
    }

    // Get member by ID
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<MemberResponse> getMemberById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
            memberService.getMemberById(id)
        );
    }

    // Update member
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<MemberResponse> updateMember(
            @PathVariable Long id,
            @RequestBody MemberRequest request) {

        return ResponseEntity.ok(
            memberService.updateMember(id, request)
        );
    }

    // Delete member
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteMember(
            @PathVariable Long id) {

        memberService.deleteMember(id);

        return ResponseEntity.noContent().build();
    }

    // Search members
    @GetMapping("/search")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<List<MemberResponse>> searchMembers(
            @RequestParam String keyword) {

        return ResponseEntity.ok(
            memberService.searchMembers(keyword)
        );
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<MemberResponse> getMyProfile(
            Authentication authentication) {

        return ResponseEntity.ok(
            memberService.getMemberByEmail(authentication.getName())
        );
    }
}
