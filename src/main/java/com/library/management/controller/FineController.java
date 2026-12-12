
package com.library.management.controller;

import com.library.management.dto.response.FineResponse;
import com.library.management.enums.FineStatus;
import com.library.management.service.FineService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/fines")
public class FineController {

    private final FineService fineService;

    public FineController(FineService fineService) {
        this.fineService = fineService;
    }

    // Get all fines
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<List<FineResponse>> getAllFines() {
        return ResponseEntity.ok(fineService.getAllFines());
    }

    // Get fine by ID
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<FineResponse> getFineById(
            @PathVariable Long id) {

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
