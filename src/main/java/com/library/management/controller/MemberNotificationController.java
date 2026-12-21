package com.library.management.controller;

import com.library.management.dto.response.NotificationCenterResponse;
import com.library.management.entity.Member;
import com.library.management.repository.MemberRepository;
import com.library.management.service.MemberNotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
public class MemberNotificationController {

    private final MemberNotificationService notificationService;
    private final MemberRepository memberRepository;

    public MemberNotificationController(
            MemberNotificationService notificationService,
            MemberRepository memberRepository
    ) {
        this.notificationService = notificationService;
        this.memberRepository = memberRepository;
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<NotificationCenterResponse> getMyNotifications(
            Authentication authentication
    ) {
        return ResponseEntity.ok(notificationService.getForMember(currentMember(authentication).getId()));
    }

    @PatchMapping("/me/{notificationId}/read")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<NotificationCenterResponse> markRead(
            @PathVariable Long notificationId,
            Authentication authentication
    ) {
        return ResponseEntity.ok(notificationService.markRead(
                currentMember(authentication).getId(), notificationId
        ));
    }

    @PostMapping("/me/read-all")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<NotificationCenterResponse> markAllRead(
            Authentication authentication
    ) {
        return ResponseEntity.ok(notificationService.markAllRead(
                currentMember(authentication).getId()
        ));
    }

    private Member currentMember(Authentication authentication) {
        return memberRepository.findByUserEmail(authentication.getName())
                .orElseThrow(() -> new IllegalArgumentException("Member profile not found."));
    }
}
