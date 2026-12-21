package com.library.management.service.impl;

import com.library.management.dto.response.MemberNotificationResponse;
import com.library.management.dto.response.NotificationCenterResponse;
import com.library.management.entity.Member;
import com.library.management.entity.MemberNotification;
import com.library.management.enums.NotificationType;
import com.library.management.repository.MemberNotificationRepository;
import com.library.management.repository.MemberRepository;
import com.library.management.service.MemberNotificationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@Transactional
public class MemberNotificationServiceImpl implements MemberNotificationService {

    private final MemberNotificationRepository notificationRepository;
    private final MemberRepository memberRepository;

    public MemberNotificationServiceImpl(
            MemberNotificationRepository notificationRepository,
            MemberRepository memberRepository
    ) {
        this.notificationRepository = notificationRepository;
        this.memberRepository = memberRepository;
    }

    @Override
    public void createIfAbsent(
            Member member,
            NotificationType type,
            String title,
            String message,
            String link,
            String eventKey
    ) {
        if (notificationRepository.existsByEventKey(eventKey)) return;

        MemberNotification notification = new MemberNotification();
        notification.setMember(member);
        notification.setType(type);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setLink(link);
        notification.setEventKey(eventKey);
        notification.setRead(false);
        notificationRepository.save(notification);
    }

    @Override
    @Transactional(readOnly = true)
    public NotificationCenterResponse getForMember(Long memberId) {
        ensureMemberExists(memberId);
        return buildResponse(memberId);
    }

    @Override
    public NotificationCenterResponse markRead(Long memberId, Long notificationId) {
        MemberNotification notification = notificationRepository
                .findByIdAndMemberId(notificationId, memberId)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found."));

        if (!notification.isRead()) {
            notification.setRead(true);
            notification.setReadAt(LocalDateTime.now());
            notificationRepository.save(notification);
        }
        return buildResponse(memberId);
    }

    @Override
    public NotificationCenterResponse markAllRead(Long memberId) {
        ensureMemberExists(memberId);
        notificationRepository.findByMemberIdAndReadFalse(memberId)
                .stream()
                .forEach(notification -> {
                    notification.setRead(true);
                    notification.setReadAt(LocalDateTime.now());
                });
        return buildResponse(memberId);
    }

    private void ensureMemberExists(Long memberId) {
        if (!memberRepository.existsById(memberId)) {
            throw new IllegalArgumentException("Member not found.");
        }
    }

    private NotificationCenterResponse buildResponse(Long memberId) {
        NotificationCenterResponse response = new NotificationCenterResponse();
        response.setNotifications(notificationRepository
                .findTop50ByMemberIdOrderByCreatedAtDesc(memberId)
                .stream()
                .map(this::map)
                .toList());
        response.setUnreadCount(
                notificationRepository.countByMemberIdAndReadFalse(memberId)
        );
        return response;
    }

    private MemberNotificationResponse map(MemberNotification notification) {
        MemberNotificationResponse response = new MemberNotificationResponse();
        response.setId(notification.getId());
        response.setType(notification.getType());
        response.setTitle(notification.getTitle());
        response.setMessage(notification.getMessage());
        response.setLink(notification.getLink());
        response.setRead(notification.isRead());
        response.setCreatedAt(notification.getCreatedAt());
        return response;
    }
}
