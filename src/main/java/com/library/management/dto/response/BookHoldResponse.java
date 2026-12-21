package com.library.management.dto.response;

import com.library.management.enums.BookHoldStatus;

import java.time.LocalDateTime;

public class BookHoldResponse {

    private Long id;

    private Long memberId;
    private String memberCode;
    private String memberName;

    private Long bookId;
    private String bookTitle;

    private BookHoldStatus status;
    private LocalDateTime requestedAt;
    private LocalDateTime readyAt;
    private LocalDateTime fulfilledAt;
    private LocalDateTime cancelledAt;

    private Long borrowingId;
    private String borrowingCode;
    private LocalDateTime pickupExpiresAt;
private LocalDateTime expiredAt;



    // Position in the waiting queue. Null when hold is not WAITING.
    private Integer queuePosition;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getMemberId() { return memberId; }
    public void setMemberId(Long memberId) { this.memberId = memberId; }

    public String getMemberCode() { return memberCode; }
    public void setMemberCode(String memberCode) { this.memberCode = memberCode; }

    public String getMemberName() { return memberName; }
    public void setMemberName(String memberName) { this.memberName = memberName; }

    public Long getBookId() { return bookId; }
    public void setBookId(Long bookId) { this.bookId = bookId; }

    public String getBookTitle() { return bookTitle; }
    public void setBookTitle(String bookTitle) { this.bookTitle = bookTitle; }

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

    public Integer getQueuePosition() { return queuePosition; }
    public void setQueuePosition(Integer queuePosition) {
        this.queuePosition = queuePosition;
    }

    public Long getBorrowingId() {
        return borrowingId;
    }

    public void setBorrowingId(Long borrowingId) {
        this.borrowingId = borrowingId;
    }

    public String getBorrowingCode() {
        return borrowingCode;
    }

    public void setBorrowingCode(String borrowingCode) {
        this.borrowingCode = borrowingCode;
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