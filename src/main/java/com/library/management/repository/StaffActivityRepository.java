package com.library.management.repository;

import com.library.management.entity.StaffActivity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StaffActivityRepository extends JpaRepository<StaffActivity, Long> {
    List<StaffActivity> findTop200ByOrderByOccurredAtDescIdDesc();
}
