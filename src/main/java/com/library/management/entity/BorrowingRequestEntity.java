package com.library.management.entity;

import com.library.management.enums.BorrowingRequestStatus;
import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "borrowing_requests")
public class BorrowingRequestEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "member_id", nullable = false)
    private Member member;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "book_id", nullable = false)
    private Book book;

    @Column(nullable = false)
    private LocalDate requestedDueDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BorrowingRequestStatus status = BorrowingRequestStatus.PENDING;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "borrowing_id", unique = true)
    private Borrowing approvedBorrowing;

    @Column(nullable = false)
    private LocalDateTime requestedAt;

    private LocalDateTime reviewedAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Member getMember() { return member; }
    public void setMember(Member member) { this.member = member; }
    public Book getBook() { return book; }
    public void setBook(Book book) { this.book = book; }
    public LocalDate getRequestedDueDate() { return requestedDueDate; }
    public void setRequestedDueDate(LocalDate requestedDueDate) { this.requestedDueDate = requestedDueDate; }
    public BorrowingRequestStatus getStatus() { return status; }
    public void setStatus(BorrowingRequestStatus status) { this.status = status; }
    public Borrowing getApprovedBorrowing() { return approvedBorrowing; }
    public void setApprovedBorrowing(Borrowing approvedBorrowing) { this.approvedBorrowing = approvedBorrowing; }
    public LocalDateTime getRequestedAt() { return requestedAt; }
    public void setRequestedAt(LocalDateTime requestedAt) { this.requestedAt = requestedAt; }
    public LocalDateTime getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(LocalDateTime reviewedAt) { this.reviewedAt = reviewedAt; }
}
