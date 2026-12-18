package com.library.management.dto.response;

import java.math.BigDecimal;

public class ReportSummaryResponse {

    private long totalBooks;
    private long totalMembers;
    private long totalBorrowings;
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

    public BigDecimal getTotalFines() {
        return totalFines;
    }

    public void setTotalFines(BigDecimal totalFines) {
        this.totalFines = totalFines;
    }
}
