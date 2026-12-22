package com.library.management.controller;

import com.library.management.dto.response.StaffActivityResponse;
import com.library.management.service.StaffActivityService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.ResponseEntity;

import java.util.List;

@RestController
@RequestMapping("/api/staff-activity")
@PreAuthorize("hasRole('ADMIN')")
public class StaffActivityController {

    private final StaffActivityService activityService;

    public StaffActivityController(StaffActivityService activityService) {
        this.activityService = activityService;
    }

    @GetMapping
    public ResponseEntity<List<StaffActivityResponse>> getRecentActivities() {
        return ResponseEntity.ok(activityService.getRecentActivities());
    }
}
