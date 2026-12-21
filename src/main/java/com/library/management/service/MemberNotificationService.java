package com.library.management.service;

import com.library.management.dto.response.NotificationCenterResponse;
import com.library.management.entity.Member;
import com.library.management.enums.NotificationType;

public interface MemberNotificationService {
    void createIfAbsent(
            Member member,
            NotificationType type,
            String title,
            String message,
            String link,
            String eventKey
    );

    NotificationCenterResponse getForMember(Long memberId);

    NotificationCenterResponse markRead(Long memberId, Long notificationId);

    NotificationCenterResponse markAllRead(Long memberId);
}
