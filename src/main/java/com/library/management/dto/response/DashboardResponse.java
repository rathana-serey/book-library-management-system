
package com.library.management.dto.response;

import java.math.BigDecimal;

public class DashboardResponse {

    private Long totalBooks;
    private Long totalMembers;
    private Long activeBorrowings;
    private Long overdueBooks;
    private BigDecimal unpaidFineAmount;

    // Generate getters and setters
    public Long getTotalBooks() {
    return totalBooks;
    }

    public void setTotalBooks(Long totalBooks) {
        this.totalBooks = totalBooks;
    }

    public Long getTotalMembers() {
        return totalMembers;
    }

    public void setTotalMembers(Long totalMembers) {
        this.totalMembers = totalMembers;
    }

    public Long getActiveBorrowings() {
        return activeBorrowings;
    }

    public void setActiveBorrowings(Long activeBorrowings) {
        this.activeBorrowings = activeBorrowings;
    }

    public Long getOverdueBooks() {
        return overdueBooks;
    }

    public void setOverdueBooks(Long overdueBooks) {
        this.overdueBooks = overdueBooks;
    }

    public BigDecimal getUnpaidFineAmount() {
        return unpaidFineAmount;
    }

    public void setUnpaidFineAmount(BigDecimal unpaidFineAmount) {
        this.unpaidFineAmount = unpaidFineAmount;
    }
}
