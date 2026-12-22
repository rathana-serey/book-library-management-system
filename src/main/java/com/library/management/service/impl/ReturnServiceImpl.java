
package com.library.management.service.impl;

import com.library.management.service.ReturnService;
import com.library.management.service.BorrowingService;
import com.library.management.service.StaffActivityService;

import com.library.management.repository.BorrowingRepository;
import com.library.management.repository.BookRepository;
import com.library.management.repository.FineRepository;

import com.library.management.entity.Borrowing;
import com.library.management.entity.Book;
import com.library.management.entity.Fine;

import com.library.management.enums.BorrowingStatus;
import com.library.management.enums.FineStatus;

import com.library.management.dto.response.BorrowingResponse;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.math.BigDecimal;

@Service
@Transactional
public class ReturnServiceImpl implements ReturnService {

    private static final BigDecimal FINE_RATE = new BigDecimal("0.50");

    private final BorrowingRepository borrowingRepository;
    private final BookRepository bookRepository;
    private final FineRepository fineRepository;
    private final BorrowingService borrowingService;
    private final StaffActivityService staffActivityService;

    public ReturnServiceImpl(
            BorrowingRepository borrowingRepository,
            BookRepository bookRepository,
            FineRepository fineRepository,
            BorrowingService borrowingService,
            StaffActivityService staffActivityService) {

        this.borrowingRepository = borrowingRepository;
        this.bookRepository = bookRepository;
        this.fineRepository = fineRepository;
        this.borrowingService = borrowingService;
        this.staffActivityService = staffActivityService;
    }

    @Override
    public BorrowingResponse returnBook(Long borrowingId) {

        // 1. Find borrowing record
        Borrowing borrowing = borrowingRepository.findByIdForUpdate(borrowingId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Borrowing record not found."
                        )
                );

        // 2. Prevent duplicate return
        if (borrowing.getStatus() == BorrowingStatus.RETURNED) {
            throw new IllegalStateException(
                    "This book has already been returned."
            );
        }

        // 3. Get associated book
        Book book = borrowing.getBook();

        // 4. Prevent incorrect stock increase
        if (book.getAvailableCopies() >= book.getTotalCopies()) {
            throw new IllegalStateException(
                    "Book availability is already at its maximum."
            );
        }

        // 5. Set return date
        LocalDate returnDate = LocalDate.now();

        borrowing.setReturnDate(returnDate);
        borrowing.setStatus(BorrowingStatus.RETURNED);
        borrowing.setUpdatedAt(LocalDateTime.now());

        // 6. Calculate overdue days
        long overdueDays = ChronoUnit.DAYS.between(
                borrowing.getDueDate(),
                returnDate
        );

        // 7. Automatically create fine if returned late
        if (overdueDays > 0) {

            if (fineRepository.existsByBorrowingId(borrowingId)) {
                throw new IllegalStateException(
                        "A fine already exists for this borrowing. Please review it before returning the book again."
                );
            }

            Fine fine = new Fine();

            fine.setBorrowing(borrowing);
            fine.setOverdueDays((int) overdueDays);

            BigDecimal fineAmount = FINE_RATE.multiply(
                    BigDecimal.valueOf(overdueDays)
            );

            fine.setAmount(fineAmount);
            fine.setStatus(FineStatus.UNPAID);

            fineRepository.save(fine);
        }

        // 8. Increase available book copies
        book.setAvailableCopies(book.getAvailableCopies() + 1);
        book.setUpdatedAt(LocalDateTime.now());

        // 9. Save changes
        borrowingRepository.save(borrowing);
        bookRepository.save(book);
        staffActivityService.record(
                "BOOK_RETURNED",
                "BORROWING",
                borrowing.getId(),
                "Processed return for borrowing " + borrowing.getBorrowingCode()
                        + " (“" + book.getTitle() + "”)."
        );

        // 10. Return updated response
        return borrowingService.getBorrowingById(borrowing.getId());
    }
}
