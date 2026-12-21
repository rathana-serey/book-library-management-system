package com.library.management.repository;

import com.library.management.entity.MemberNotification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MemberNotificationRepository
        extends JpaRepository<MemberNotification, Long> {

    List<MemberNotification> findTop50ByMemberIdOrderByCreatedAtDesc(Long memberId);

    List<MemberNotification> findByMemberIdAndReadFalse(Long memberId);

    long countByMemberIdAndReadFalse(Long memberId);

    Optional<MemberNotification> findByIdAndMemberId(Long id, Long memberId);

    boolean existsByEventKey(String eventKey);
}
