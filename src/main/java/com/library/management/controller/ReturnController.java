
package com.library.management.controller;

import com.library.management.service.ReturnService;
import com.library.management.dto.response.BorrowingResponse;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/api/returns")
@CrossOrigin(origins = "*")
public class ReturnController {

    private final ReturnService returnService;

    public ReturnController(ReturnService returnService) {
        this.returnService = returnService;
    }

    // Return a borrowed book
    @PostMapping("/{borrowingId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public ResponseEntity<BorrowingResponse> returnBook(
            @PathVariable Long borrowingId) {

        BorrowingResponse response =
                returnService.returnBook(borrowingId);

        return ResponseEntity.ok(response);
    }
}
