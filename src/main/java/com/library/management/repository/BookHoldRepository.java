package com.library.management.repository;

import com.library.management.entity.BookHold;
import com.library.management.enums.BookHoldStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;

import java.util.List;
import java.util.Optional;

public interface BookHoldRepository extends JpaRepository<BookHold, Long> {

    // Lock hold while a librarian marks it ready or cancels it.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT h FROM BookHold h WHERE h.id = :id")
    Optional<BookHold> findByIdForUpdate(@Param("id") Long id);

    // Waiting queue for a book: earliest request goes first.
    List<BookHold> findByBookIdAndStatusOrderByRequestedAtAscIdAsc(
            Long bookId,
            BookHoldStatus status
    );

    // All holds for one member, newest first.
    List<BookHold> findByMemberIdOrderByRequestedAtDesc(Long memberId);

    List<BookHold> findByStatusOrderByRequestedAtAscIdAsc(
        BookHoldStatus status
        );

    // Check whether this member already has a waiting or ready hold for this book.
    @Query("""
            SELECT CASE WHEN COUNT(h) > 0 THEN true ELSE false END
            FROM BookHold h
            WHERE h.member.id = :memberId
              AND h.book.id = :bookId
              AND h.status IN :statuses
            """)
    boolean existsActiveHold(
            @Param("memberId") Long memberId,
            @Param("bookId") Long bookId,
            @Param("statuses") List<BookHoldStatus> statuses
    );
    boolean existsByBookIdAndStatus(Long bookId, BookHoldStatus status);

    List<BookHold> findByStatusAndPickupExpiresAtBefore(
                BookHoldStatus status,
                LocalDateTime dateTime
        );
}