package com.library.management.controller;

import com.library.management.dto.response.BookHoldResponse;
import com.library.management.entity.Member;
import com.library.management.repository.MemberRepository;
import com.library.management.service.BookHoldService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import com.library.management.dto.request.BorrowingRequest;

import java.util.List;

@RestController
@RequestMapping("/api/book-holds")
@CrossOrigin(origins = "*")
public class BookHoldController {

    private final BookHoldService bookHoldService;
    private final MemberRepository memberRepository;

    public BookHoldController(
            BookHoldService bookHoldService,
            MemberRepository memberRepository
    ) {
        this.bookHoldService = bookHoldService;
        this.memberRepository = memberRepository;
    }

    // Member places a hold. The server gets member ID from the login session.
    @PostMapping("/me/{bookId}")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<BookHoldResponse> placeMyHold(
            @PathVariable Long bookId,
            Authentication authentication
    ) {
        Member member = getCurrentMember(authentication);

        BookHoldResponse response =
                bookHoldService.placeHold(member.getId(), bookId);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Member views their own holds.
    @GetMapping("/me")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<List<BookHoldResponse>> getMyHolds(
            Authentication authentication
    ) {
        Member member = getCurrentMember(authentication);

        return ResponseEntity.ok(
                bookHoldService.getMyHolds(member.getId())
        );
    }

    // Member cancels only their own hold.
    @DeleteMapping("/me/{holdId}")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<BookHoldResponse> cancelMyHold(
            @PathVariable Long holdId,
            Authentication authentication
    ) {
        Member member = getCurrentMember(authentication);

        return ResponseEntity.ok(
                bookHoldService.cancelHold(holdId, member.getId())
        );
    }

    // Admin and librarian can view one book's waiting queue.
    @GetMapping("/book/{bookId}/queue")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<List<BookHoldResponse>> getBookQueue(
            @PathVariable Long bookId
    ) {
        return ResponseEntity.ok(
                bookHoldService.getWaitingQueue(bookId)
        );
    }

    @GetMapping("/book/{bookId}/ready")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<List<BookHoldResponse>> getReadyHolds(
            @PathVariable Long bookId
    ) {
        return ResponseEntity.ok(bookHoldService.getReadyHolds(bookId));
    }

    // Admin and librarian can view all waiting holds.
    @GetMapping("/waiting")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<List<BookHoldResponse>> getAllWaitingHolds() {
        return ResponseEntity.ok(bookHoldService.getAllWaitingHolds());
    }

    // Librarian marks the first eligible hold ready for pickup.
    @PostMapping("/{holdId}/ready")
    @PreAuthorize("hasRole('LIBRARIAN')")
    public ResponseEntity<BookHoldResponse> markReadyForPickup(
            @PathVariable Long holdId
    ) {
        return ResponseEntity.ok(
                bookHoldService.markReadyForPickup(holdId)
        );
    }

    // Admin and librarian can cancel any waiting or ready hold.
    @DeleteMapping("/{holdId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<BookHoldResponse> cancelHoldAsStaff(
            @PathVariable Long holdId
    ) {
        return ResponseEntity.ok(
                bookHoldService.cancelHold(holdId, null)
        );
    }

    @PostMapping("/{holdId}/checkout")
    @PreAuthorize("hasRole('LIBRARIAN')")
    public ResponseEntity<BookHoldResponse> checkoutReadyHold(
            @PathVariable Long holdId,
            @RequestBody BorrowingRequest request
    ) {
        return ResponseEntity.ok(
                bookHoldService.checkoutReadyHold(holdId, request.getDueDate())
        );
    }

    private Member getCurrentMember(Authentication authentication) {
        return memberRepository.findByUserEmail(authentication.getName())
                .orElseThrow(() ->
                        new IllegalArgumentException("Member profile not found.")
                );
    }
}
