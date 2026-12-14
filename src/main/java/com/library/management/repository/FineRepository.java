package com.library.management.repository;

import com.library.management.entity.Fine;
import com.library.management.enums.FineStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.math.BigDecimal;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.time.LocalDateTime;

public interface FineRepository extends JpaRepository<Fine, Long> {

    Optional<Fine> findByBorrowingId(Long borrowingId);

    boolean existsByBorrowingId(Long borrowingId);
    boolean existsByIdAndBorrowingMemberId(Long id, Long memberId);

    List<Fine> findByStatus(FineStatus status);

    List<Fine> findByBorrowingMemberId(Long memberId);

@Query("SELECT COALESCE(SUM(f.amount), 0) FROM Fine f WHERE f.status = :status")
BigDecimal getTotalAmountByStatus(@Param("status") FineStatus status);

    long countByCreatedAtBetween(
        LocalDateTime start,
        LocalDateTime end
    );

    @Query("""
        SELECT COALESCE(SUM(f.amount), 0)
        FROM Fine f
        WHERE f.status = :status
          AND f.createdAt >= :start
          AND f.createdAt <= :end
    """)
    BigDecimal getTotalAmountByStatusAndCreatedAtBetween(
        @Param("status") FineStatus status,
        @Param("start") LocalDateTime start,
        @Param("end") LocalDateTime end
    );
}