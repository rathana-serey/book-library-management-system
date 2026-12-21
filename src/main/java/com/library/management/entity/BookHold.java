package com.library.management.entity;

import com.library.management.enums.BookHoldStatus;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "book_holds")
public class BookHold {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "member_id", nullable = false)
    private Member member;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "book_id", nullable = false)
    private Book book;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private BookHoldStatus status = BookHoldStatus.WAITING;

    @Column(nullable = false)
    private LocalDateTime requestedAt;

    private LocalDateTime readyAt;

    private LocalDateTime fulfilledAt;

    private LocalDateTime cancelledAt;

    private LocalDateTime pickupExpiresAt;

    private LocalDateTime expiredAt;

    @PrePersist
    void onCreate() {
        if (requestedAt == null) {
            requestedAt = LocalDateTime.now();
        }
        if (status == null) {
            status = BookHoldStatus.WAITING;
        }
    }

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "borrowing_id", unique = true)
    private Borrowing borrowing;

    public Borrowing getBorrowing() {
        return borrowing;
    }

    public void setBorrowing(Borrowing borrowing) {
        this.borrowing = borrowing;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Member getMember() { return member; }
    public void setMember(Member member) { this.member = member; }

    public Book getBook() { return book; }
    public void setBook(Book book) { this.book = book; }

    public BookHoldStatus getStatus() { return status; }
    public void setStatus(BookHoldStatus status) { this.status = status; }

    public LocalDateTime getRequestedAt() { return requestedAt; }
    public void setRequestedAt(LocalDateTime requestedAt) {
        this.requestedAt = requestedAt;
    }

    public LocalDateTime getReadyAt() { return readyAt; }
    public void setReadyAt(LocalDateTime readyAt) { this.readyAt = readyAt; }

    public LocalDateTime getFulfilledAt() { return fulfilledAt; }
    public void setFulfilledAt(LocalDateTime fulfilledAt) {
        this.fulfilledAt = fulfilledAt;
    }

    public LocalDateTime getCancelledAt() { return cancelledAt; }
    public void setCancelledAt(LocalDateTime cancelledAt) {
        this.cancelledAt = cancelledAt;
    }
    public LocalDateTime getPickupExpiresAt() {
    return pickupExpiresAt;
    }

    public void setPickupExpiresAt(LocalDateTime pickupExpiresAt) {
        this.pickupExpiresAt = pickupExpiresAt;
    }

    public LocalDateTime getExpiredAt() {
        return expiredAt;
    }

    public void setExpiredAt(LocalDateTime expiredAt) {
        this.expiredAt = expiredAt;
    }
}