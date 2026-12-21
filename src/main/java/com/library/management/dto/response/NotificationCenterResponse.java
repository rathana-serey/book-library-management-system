package com.library.management.dto.response;

import java.util.List;

public class NotificationCenterResponse {
    private List<MemberNotificationResponse> notifications;
    private long unreadCount;

    public List<MemberNotificationResponse> getNotifications() { return notifications; }
    public void setNotifications(List<MemberNotificationResponse> notifications) {
        this.notifications = notifications;
    }
    public long getUnreadCount() { return unreadCount; }
    public void setUnreadCount(long unreadCount) { this.unreadCount = unreadCount; }
}
