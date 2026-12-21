package com.library.management.dto.response;

import com.library.management.enums.BorrowingRequestStatus;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class BorrowingRequestResponse {
    private Long id;
    private Long memberId;
    private String memberCode;
    private String memberName;
    private Long bookId;
    private String bookTitle;
    private LocalDate requestedDueDate;
    private BorrowingRequestStatus status;
    private LocalDateTime requestedAt;
    private LocalDateTime reviewedAt;
    private Long approvedBorrowingId;
    private String approvedBorrowingCode;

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
    public LocalDate getRequestedDueDate() { return requestedDueDate; }
    public void setRequestedDueDate(LocalDate requestedDueDate) { this.requestedDueDate = requestedDueDate; }
    public BorrowingRequestStatus getStatus() { return status; }
    public void setStatus(BorrowingRequestStatus status) { this.status = status; }
    public LocalDateTime getRequestedAt() { return requestedAt; }
    public void setRequestedAt(LocalDateTime requestedAt) { this.requestedAt = requestedAt; }
    public LocalDateTime getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(LocalDateTime reviewedAt) { this.reviewedAt = reviewedAt; }
    public Long getApprovedBorrowingId() { return approvedBorrowingId; }
    public void setApprovedBorrowingId(Long approvedBorrowingId) { this.approvedBorrowingId = approvedBorrowingId; }
    public String getApprovedBorrowingCode() { return approvedBorrowingCode; }
    public void setApprovedBorrowingCode(String approvedBorrowingCode) { this.approvedBorrowingCode = approvedBorrowingCode; }
}
