package com.library.management.service;

import com.library.management.dto.response.BookHoldResponse;

import java.util.List;
import java.time.LocalDate;

public interface BookHoldService {

    // Member places a hold when the book has no available copies.
    BookHoldResponse placeHold(Long memberId, Long bookId);

    // Member views their own holds.
    List<BookHoldResponse> getMyHolds(Long memberId);

    // Staff views the waiting queue for one book.
    List<BookHoldResponse> getWaitingQueue(Long bookId);

    List<BookHoldResponse> getReadyHolds(Long bookId);

    // Staff views all waiting holds.
    List<BookHoldResponse> getAllWaitingHolds();

    // Librarian marks the first waiting hold ready for pickup.
    BookHoldResponse markReadyForPickup(Long holdId);

    // Member cancels their own hold; staff may cancel any hold.
    BookHoldResponse cancelHold(Long holdId, Long requestingMemberId);

    BookHoldResponse checkoutReadyHold(Long holdId, LocalDate dueDate);
}
