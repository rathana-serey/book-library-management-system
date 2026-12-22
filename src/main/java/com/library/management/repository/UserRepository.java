
package com.library.management.repository;

import com.library.management.entity.User;
import com.library.management.enums.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);
    boolean existsByEmailAndIdNot(String email, Long id);

    long countByRole(Role role);

    long countByRoleAndEnabled(Role role, boolean enabled);

    @Query("""
        SELECT u FROM User u
        WHERE (:keyword IS NULL OR
               LOWER(u.fullName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR
               LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%')))
          AND (:role IS NULL OR u.role = :role)
          AND (:enabled IS NULL OR u.enabled = :enabled)
        ORDER BY u.createdAt DESC
    """)
    List<User> searchUsers(
        @Param("keyword") String keyword,
        @Param("role") Role role,
        @Param("enabled") Boolean enabled
    );
}
