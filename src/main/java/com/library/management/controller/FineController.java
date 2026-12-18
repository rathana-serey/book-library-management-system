
package com.library.management.controller;

import com.library.management.dto.response.FineResponse;
import com.library.management.enums.FineStatus;
import com.library.management.service.FineService;
import com.library.management.entity.Member;
import com.library.management.repository.MemberRepository;
import com.library.management.repository.FineRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/fines")
public class FineController {

    private final FineService fineService;
    private final MemberRepository memberRepository;
    private final FineRepository fineRepository;

    public FineController(
            FineService fineService,
            MemberRepository memberRepository,
            FineRepository fineRepository) {
        this.fineService = fineService;
        this.memberRepository = memberRepository;
        this.fineRepository = fineRepository;
    }

    // Get all fines
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN', 'MEMBER')")
    public ResponseEntity<List<FineResponse>> getAllFines(Authentication authentication) {
        if (authentication.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_MEMBER"))) {
            Member member = memberRepository.findByUserEmail(authentication.getName())
                    .orElseThrow(() -> new IllegalArgumentException("Member profile not found."));
            return ResponseEntity.ok(fineService.getFinesByMember(member.getId()));
        }
        return ResponseEntity.ok(fineService.getAllFines());
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<List<FineResponse>> getMyFines(Authentication authentication) {
        Member member = memberRepository.findByUserEmail(authentication.getName())
                .orElseThrow(() -> new IllegalArgumentException("Member profile not found."));
        return ResponseEntity.ok(fineService.getFinesByMember(member.getId()));
    }

    // Get fine by ID
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN', 'MEMBER')")
    public ResponseEntity<FineResponse> getFineById(
            @PathVariable Long id,
            Authentication authentication) {

        if (authentication.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_MEMBER"))) {
            Member member = memberRepository.findByUserEmail(authentication.getName())
                    .orElseThrow(() -> new IllegalArgumentException("Member profile not found."));
            if (!fineRepository.existsByIdAndBorrowingMemberId(id, member.getId())) {
                fineService.getFineById(id);
                throw new org.springframework.security.access.AccessDeniedException(
                        "You can only view your own fines."
                );
            }
        }

        return ResponseEntity.ok(fineService.getFineById(id));
    }

    // Get fines by status
    @GetMapping("/status/{status}")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<List<FineResponse>> getFinesByStatus(
            @PathVariable FineStatus status) {

        return ResponseEntity.ok(
                fineService.getFinesByStatus(status)
        );
    }

    // Get fines by member
    @GetMapping("/member/{memberId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<List<FineResponse>> getFinesByMember(
            @PathVariable Long memberId) {

        return ResponseEntity.ok(
                fineService.getFinesByMember(memberId)
        );
    }

    // Pay fine
    @PutMapping("/{id}/pay")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<FineResponse> payFine(
            @PathVariable Long id) {

        return ResponseEntity.ok(fineService.payFine(id));
    }
}
