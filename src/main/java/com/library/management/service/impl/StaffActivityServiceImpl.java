package com.library.management.service.impl;

import com.library.management.dto.response.StaffActivityResponse;
import com.library.management.entity.StaffActivity;
import com.library.management.repository.StaffActivityRepository;
import com.library.management.service.StaffActivityService;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class StaffActivityServiceImpl implements StaffActivityService {

    private final StaffActivityRepository activityRepository;

    public StaffActivityServiceImpl(StaffActivityRepository activityRepository) {
        this.activityRepository = activityRepository;
    }

    @Override
    public void record(String action, String targetType, Long targetId, String summary) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String actorEmail = authentication == null ? "system" : authentication.getName();
        String actorRole = authentication == null
                ? "SYSTEM"
                : authentication.getAuthorities().stream()
                    .map(authority -> authority.getAuthority())
                    .filter(authority -> authority.startsWith("ROLE_"))
                    .map(authority -> authority.substring("ROLE_".length()))
                    .findFirst()
                    .orElse("STAFF");

        recordAs(actorEmail, actorRole, action, targetType, targetId, summary);
    }

    @Override
    public void recordAs(String actorEmail, String actorRole, String action, String targetType, Long targetId, String summary) {

        StaffActivity activity = new StaffActivity();
        activity.setActorEmail(actorEmail);
        activity.setActorRole(actorRole);
        activity.setAction(action);
        activity.setTargetType(targetType);
        activity.setTargetId(targetId);
        activity.setSummary(summary);
        activityRepository.save(activity);
    }

    @Override
    @Transactional(readOnly = true)
    public List<StaffActivityResponse> getRecentActivities() {
        return activityRepository.findTop200ByOrderByOccurredAtDescIdDesc()
                .stream()
                .map(this::map)
                .toList();
    }

    private StaffActivityResponse map(StaffActivity activity) {
        StaffActivityResponse response = new StaffActivityResponse();
        response.setId(activity.getId());
        response.setActorEmail(activity.getActorEmail());
        response.setActorRole(activity.getActorRole());
        response.setAction(activity.getAction());
        response.setTargetType(activity.getTargetType());
        response.setTargetId(activity.getTargetId());
        response.setSummary(activity.getSummary());
        response.setOccurredAt(activity.getOccurredAt());
        return response;
    }
}
