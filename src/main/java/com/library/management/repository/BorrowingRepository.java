
package com.library.management.repository;

import com.library.management.entity.Borrowing;
import com.library.management.enums.BorrowingStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
<<<<<<< Updated upstream
=======
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
>>>>>>> Stashed changes

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BorrowingRepository
        extends JpaRepository<Borrowing, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Borrowing b WHERE b.id = :id")
    Optional<Borrowing> findByIdForUpdate(@Param("id") Long id);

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

    long countByStatusAndDueDateLessThan(BorrowingStatus status, LocalDate dueDate);

    long countByStatusAndDueDateGreaterThanEqual(BorrowingStatus status, LocalDate dueDate);

    List<Borrowing> findByStatusAndDueDateBefore(BorrowingStatus status, LocalDate dueDate);

}
