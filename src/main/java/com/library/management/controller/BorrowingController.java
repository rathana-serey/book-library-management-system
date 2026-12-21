
package com.library.management.controller;

import com.library.management.service.BorrowingService;
import com.library.management.dto.request.BorrowingRequest;
import com.library.management.dto.response.BorrowingResponse;
import com.library.management.dto.response.BorrowingRequestResponse;
import com.library.management.entity.Member;
import com.library.management.repository.MemberRepository;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;

import java.util.List;

@RestController
@RequestMapping("/api/borrowings")
@CrossOrigin(origins = "*")
public class BorrowingController {

    private final BorrowingService borrowingService;
    private final MemberRepository memberRepository;

    public BorrowingController(BorrowingService borrowingService, MemberRepository memberRepository) {
        this.borrowingService = borrowingService;
        this.memberRepository = memberRepository;
    }

    // Create borrowing
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<BorrowingResponse> createBorrowing(
            @RequestBody BorrowingRequest request) {

        BorrowingResponse response =
                borrowingService.createBorrowing(request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(response);
    }

    @PostMapping("/me")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<BorrowingRequestResponse> createMyBorrowing(
            @RequestBody BorrowingRequest request,
            Authentication authentication) {

        Member member = memberRepository.findByUserEmail(authentication.getName())
                .orElseThrow(() ->
                        new IllegalArgumentException("Member profile not found.")
                );

        request.setMemberId(member.getId());

        BorrowingRequestResponse response =
                borrowingService.submitBorrowingRequest(member.getId(), request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/requests/me")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<List<BorrowingRequestResponse>> getMyBorrowingRequests(Authentication authentication) {
        Member member = memberRepository.findByUserEmail(authentication.getName())
                .orElseThrow(() -> new IllegalArgumentException("Member profile not found."));
        return ResponseEntity.ok(borrowingService.getBorrowingRequestsByMember(member.getId()));
    }

    @GetMapping("/requests")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<List<BorrowingRequestResponse>> getPendingBorrowingRequests() {
        return ResponseEntity.ok(borrowingService.getPendingBorrowingRequests());
    }

    @PostMapping("/requests/{id}/approve")
    @PreAuthorize("hasRole('LIBRARIAN')")
    public ResponseEntity<BorrowingResponse> approveBorrowingRequest(@PathVariable Long id) {
        return ResponseEntity.ok(borrowingService.approveBorrowingRequest(id));
    }

    @PostMapping("/requests/{id}/reject")
    @PreAuthorize("hasRole('LIBRARIAN')")
    public ResponseEntity<BorrowingRequestResponse> rejectBorrowingRequest(@PathVariable Long id) {
        return ResponseEntity.ok(borrowingService.rejectBorrowingRequest(id));
    }

    // Get all borrowings
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN', 'MEMBER')")
    public ResponseEntity<List<BorrowingResponse>> getAllBorrowings(Authentication authentication) {

        if (authentication.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_MEMBER"))) {
            Member member = memberRepository.findByUserEmail(authentication.getName())
                    .orElseThrow(() -> new IllegalArgumentException("Member profile not found."));
            return ResponseEntity.ok(
                    borrowingService.getBorrowingsByMember(member.getId())
            );
        }

        return ResponseEntity.ok(
                borrowingService.getAllBorrowings()
        );
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<List<BorrowingResponse>> getMyBorrowings(Authentication authentication) {
        Member member = memberRepository.findByUserEmail(authentication.getName())
                .orElseThrow(() -> new IllegalArgumentException("Member profile not found."));
        return ResponseEntity.ok(
                borrowingService.getBorrowingsByMember(member.getId())
        );
    }

    // Get borrowing by ID
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN', 'MEMBER')")
    public ResponseEntity<BorrowingResponse> getBorrowingById(
            @PathVariable Long id,
            Authentication authentication) {

        if (authentication.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_MEMBER"))) {
            Member member = memberRepository.findByUserEmail(authentication.getName())
                    .orElseThrow(() -> new IllegalArgumentException("Member profile not found."));
            BorrowingResponse borrowing = borrowingService.getBorrowingById(id);
            if (!member.getId().equals(borrowing.getMemberId())) {
                throw new org.springframework.security.access.AccessDeniedException(
                        "You can only view your own borrowing records."
                );
            }
            return ResponseEntity.ok(borrowing);
        }

        return ResponseEntity.ok(
                borrowingService.getBorrowingById(id)
        );
    }

    // Get borrowings by member
    @GetMapping("/member/{memberId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<List<BorrowingResponse>> getBorrowingsByMember(
            @PathVariable Long memberId) {

        return ResponseEntity.ok(
                borrowingService.getBorrowingsByMember(memberId)
        );
    }

    // Get borrowings by book
    @GetMapping("/book/{bookId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<List<BorrowingResponse>> getBorrowingsByBook(
            @PathVariable Long bookId) {

        return ResponseEntity.ok(
                borrowingService.getBorrowingsByBook(bookId)
        );
    }

    // Search borrowings
    @GetMapping("/search")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<List<BorrowingResponse>> searchBorrowings(
            @RequestParam String keyword) {

        return ResponseEntity.ok(
                borrowingService.searchBorrowings(keyword)
        );
    }

    // Filter by status
    @GetMapping("/status/{status}")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<List<BorrowingResponse>> getBorrowingsByStatus(
            @PathVariable String status) {

        return ResponseEntity.ok(
                borrowingService.getBorrowingsByStatus(status)
        );
    }

    // Update borrowing due date
    @PutMapping("/{id}/due-date")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<BorrowingResponse> updateDueDate(
            @PathVariable Long id,
            @RequestBody BorrowingRequest request) {

        return ResponseEntity.ok(
                borrowingService.updateDueDate(id, request)
        );
    }
}
