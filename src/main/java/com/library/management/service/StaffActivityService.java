package com.library.management.service;

import com.library.management.dto.response.StaffActivityResponse;

import java.util.List;

public interface StaffActivityService {
    void record(String action, String targetType, Long targetId, String summary);
    void recordAs(String actorEmail, String actorRole, String action, String targetType, Long targetId, String summary);
    List<StaffActivityResponse> getRecentActivities();
}
