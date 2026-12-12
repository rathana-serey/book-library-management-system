package com.library.management.repository;

import com.library.management.entity.Fine;
import com.library.management.enums.FineStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FineRepository extends JpaRepository<Fine, Long> {

    Optional<Fine> findByBorrowingId(Long borrowingId);

    boolean existsByBorrowingId(Long borrowingId);

    List<Fine> findByStatus(FineStatus status);

    List<Fine> findByBorrowingMemberId(Long memberId);
}