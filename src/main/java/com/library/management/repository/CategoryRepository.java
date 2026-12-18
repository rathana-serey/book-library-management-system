
package com.library.management.repository;

import com.library.management.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {

    // Check duplicate category name
    boolean existsByNameIgnoreCase(String name);

    // Check duplicate name while excluding current category
    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    // Search categories by name
    List<Category> findByNameContainingIgnoreCase(String keyword);

}
