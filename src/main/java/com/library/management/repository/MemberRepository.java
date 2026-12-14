
package com.library.management.repository;

import com.library.management.entity.Member;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.List;
import java.time.LocalDate;

public interface MemberRepository extends JpaRepository<Member, Long> {

    Optional<Member> findByMemberCode(String memberCode);

    Optional<Member> findByUserId(Long userId);
    Optional<Member> findByUserEmail(String email);

    boolean existsByMemberCode(String memberCode);

    List<Member> findByMemberCodeContainingIgnoreCaseOrUserFullNameContainingIgnoreCaseOrUserEmailContainingIgnoreCase(
            String memberCode,
            String fullName,
            String email
    );

    long countByMembershipDateBetween(LocalDate start, LocalDate end);

}
