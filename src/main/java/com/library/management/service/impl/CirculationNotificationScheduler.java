package com.library.management.service.impl;

import com.library.management.entity.Borrowing;
import com.library.management.enums.BorrowingStatus;
import com.library.management.enums.NotificationType;
import com.library.management.repository.BorrowingRepository;
import com.library.management.service.MemberNotificationService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Component
public class CirculationNotificationScheduler {

    private final BorrowingRepository borrowingRepository;
    private final MemberNotificationService notificationService;

    public CirculationNotificationScheduler(
            BorrowingRepository borrowingRepository,
            MemberNotificationService notificationService
    ) {
        this.borrowingRepository = borrowingRepository;
        this.notificationService = notificationService;
    }

    @Scheduled(fixedDelayString = "${library.notifications.scan-ms:3600000}")
    @Transactional
    public void createDueAndOverdueNotifications() {
        LocalDate today = LocalDate.now();

        borrowingRepository.findByStatusAndDueDateBetween(
                        BorrowingStatus.BORROWED, today, today.plusDays(3)
                ).forEach(borrowing -> createDueSoonNotification(borrowing));

        borrowingRepository.findByStatusAndDueDateBefore(
                        BorrowingStatus.BORROWED, today
                ).forEach(this::createOverdueNotification);
    }

    private void createDueSoonNotification(Borrowing borrowing) {
        String eventKey = "DUE_SOON:" + borrowing.getId() + ":" + borrowing.getDueDate();
        notificationService.createIfAbsent(
                borrowing.getMember(),
                NotificationType.DUE_SOON,
                "Book due soon",
                "“" + borrowing.getBook().getTitle() + "” is due on "
                        + borrowing.getDueDate() + ". Please return it on time.",
                "/borrowings/" + borrowing.getId(),
                eventKey
        );
    }

    private void createOverdueNotification(Borrowing borrowing) {
        String eventKey = "OVERDUE:" + borrowing.getId();
        notificationService.createIfAbsent(
                borrowing.getMember(),
                NotificationType.OVERDUE,
                "Book overdue",
                "“" + borrowing.getBook().getTitle() + "” was due on "
                        + borrowing.getDueDate() + ". Please return it as soon as possible.",
                "/borrowings/" + borrowing.getId(),
                eventKey
        );
    }
}
