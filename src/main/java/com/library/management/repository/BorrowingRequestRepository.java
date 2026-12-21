package com.library.management.repository;

import com.library.management.entity.BorrowingRequestEntity;
import com.library.management.enums.BorrowingRequestStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BorrowingRequestRepository extends JpaRepository<BorrowingRequestEntity, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM BorrowingRequestEntity r WHERE r.id = :id")
    Optional<BorrowingRequestEntity> findByIdForUpdate(@Param("id") Long id);

    List<BorrowingRequestEntity> findByMemberIdOrderByRequestedAtDesc(Long memberId);

    List<BorrowingRequestEntity> findByStatusOrderByRequestedAtAsc(BorrowingRequestStatus status);

    boolean existsByMemberIdAndBookIdAndStatus(
            Long memberId,
            Long bookId,
            BorrowingRequestStatus status
    );
}
