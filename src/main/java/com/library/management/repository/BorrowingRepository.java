
package com.library.management.repository;

import com.library.management.entity.Borrowing;
import com.library.management.enums.BorrowingStatus;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

import com.library.management.enums.BorrowingStatus;
import java.time.LocalDate;

public interface BorrowingRepository
        extends JpaRepository<Borrowing, Long> {

    // Find borrowing by borrowing code
    Optional<Borrowing> findByBorrowingCode(String borrowingCode);

    // Check duplicate borrowing code
    boolean existsByBorrowingCode(String borrowingCode);

    // Find borrowings by member
    List<Borrowing> findByMemberId(Long memberId);

    // Find borrowings by book
    List<Borrowing> findByBookId(Long bookId);

    // Find borrowings by status
    List<Borrowing> findByStatus(BorrowingStatus status);

    // Find active borrowings by member
    List<Borrowing> findByMemberIdAndStatus(
        Long memberId,
        BorrowingStatus status
    );

    // Search by borrowing code
    List<Borrowing> findByBorrowingCodeContainingIgnoreCase(
        String borrowingCode
    );


    List<Borrowing>
    findByBorrowingCodeContainingIgnoreCaseOrMemberMemberCodeContainingIgnoreCaseOrMemberUserFullNameContainingIgnoreCaseOrMemberUserEmailContainingIgnoreCaseOrBookTitleContainingIgnoreCaseOrBookIsbnContainingIgnoreCase(
            String borrowingCode,
            String memberCode,
            String memberName,
            String memberEmail,
            String bookTitle,
            String bookIsbn
    );
    long countByStatus(BorrowingStatus status);

    long countByStatusAndDueDateBefore(
        BorrowingStatus status,
        LocalDate dueDate
    );

}
