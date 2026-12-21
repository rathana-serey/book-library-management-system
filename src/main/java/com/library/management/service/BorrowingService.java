
package com.library.management.service;

import com.library.management.dto.request.BorrowingRequest;
import com.library.management.dto.response.BorrowingResponse;
import com.library.management.dto.response.BorrowingRequestResponse;

import java.util.List;

public interface BorrowingService {

    // Create a new borrowing record
    BorrowingResponse createBorrowing(BorrowingRequest request);

    BorrowingRequestResponse submitBorrowingRequest(Long memberId, BorrowingRequest request);
    List<BorrowingRequestResponse> getBorrowingRequestsByMember(Long memberId);
    List<BorrowingRequestResponse> getPendingBorrowingRequests();
    BorrowingResponse approveBorrowingRequest(Long requestId);
    BorrowingRequestResponse rejectBorrowingRequest(Long requestId);

    // Get all borrowing records
    List<BorrowingResponse> getAllBorrowings();

    // Get borrowing by ID
    BorrowingResponse getBorrowingById(Long id);

    // Get borrowings by member
    List<BorrowingResponse> getBorrowingsByMember(Long memberId);

    // Get borrowings by book
    List<BorrowingResponse> getBorrowingsByBook(Long bookId);

    // Search borrowings by keyword
    List<BorrowingResponse> searchBorrowings(String keyword);

    // Get borrowings by status
    List<BorrowingResponse> getBorrowingsByStatus(String status);

    // Update borrowing due date
    BorrowingResponse updateDueDate(Long id, BorrowingRequest request);
}
