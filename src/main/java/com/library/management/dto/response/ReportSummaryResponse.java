package com.library.management.dto.response;

import java.math.BigDecimal;

public class ReportSummaryResponse {

    private long totalBooks;
    private long totalMembers;
    private long totalBorrowings;
    private long currentlyOverdue;
    private BigDecimal totalFines;

    public long getTotalBooks() {
        return totalBooks;
    }

    public void setTotalBooks(long totalBooks) {
        this.totalBooks = totalBooks;
    }

    public long getTotalMembers() {
        return totalMembers;
    }

    public void setTotalMembers(long totalMembers) {
        this.totalMembers = totalMembers;
    }

    public long getTotalBorrowings() {
        return totalBorrowings;
    }

    public void setTotalBorrowings(long totalBorrowings) {
        this.totalBorrowings = totalBorrowings;
    }

    public long getCurrentlyOverdue() {
        return currentlyOverdue;
    }

    public void setCurrentlyOverdue(long currentlyOverdue) {
        this.currentlyOverdue = currentlyOverdue;
    }

    public BigDecimal getTotalFines() {
        return totalFines;
    }

    public void setTotalFines(BigDecimal totalFines) {
        this.totalFines = totalFines;
    }
}
