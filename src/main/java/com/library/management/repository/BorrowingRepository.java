
package com.library.management.repository;

import com.library.management.entity.Borrowing;
import com.library.management.enums.BorrowingStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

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

    List<Borrowing> findByStatusAndDueDateBetween(
            BorrowingStatus status,
            LocalDate startDate,
            LocalDate endDate
    );

    long countByBorrowingDateBetween(LocalDate start, LocalDate end);

    @Query(value = """
        SELECT DATE_FORMAT(b.borrowing_date, '%Y-%m'), COUNT(*)
        FROM borrowings b
        WHERE (:startDate IS NULL OR b.borrowing_date >= :startDate)
          AND (:endDate IS NULL OR b.borrowing_date <= :endDate)
        GROUP BY DATE_FORMAT(b.borrowing_date, '%Y-%m')
        ORDER BY DATE_FORMAT(b.borrowing_date, '%Y-%m')
    """, nativeQuery = true)
    List<Object[]> getBorrowingTrend(
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate
    );

    @Query(value = """
        SELECT b.id, b.title, b.cover_image_url, COUNT(br.id)
        FROM borrowings br
        JOIN books b ON b.id = br.book_id
        WHERE (:startDate IS NULL OR br.borrowing_date >= :startDate)
          AND (:endDate IS NULL OR br.borrowing_date <= :endDate)
        GROUP BY b.id, b.title, b.cover_image_url
        ORDER BY COUNT(br.id) DESC, b.title
        LIMIT :limit
    """, nativeQuery = true)
    List<Object[]> getTopBooks(
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate,
        @Param("limit") int limit
    );

    @Query(value = """
        SELECT m.id, u.full_name, COUNT(br.id), m.status
        FROM borrowings br
        JOIN members m ON m.id = br.member_id
        JOIN users u ON u.id = m.user_id
        WHERE (:startDate IS NULL OR br.borrowing_date >= :startDate)
          AND (:endDate IS NULL OR br.borrowing_date <= :endDate)
        GROUP BY m.id, u.full_name, m.status
        ORDER BY COUNT(br.id) DESC, u.full_name
        LIMIT :limit
    """, nativeQuery = true)
    List<Object[]> getMemberActivity(
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate,
        @Param("limit") int limit
    );

}
