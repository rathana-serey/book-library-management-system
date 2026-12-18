package com.library.management.dto.response;

public class BookReportResponse {

    private Long id;
    private String title;
    private String coverImageUrl;
    private long borrowCount;
    private long totalCopies;
    private long availableCopies;
    private long borrowedCopies;
    private long reservedCopies;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getCoverImageUrl() {
        return coverImageUrl;
    }

    public void setCoverImageUrl(String coverImageUrl) {
        this.coverImageUrl = coverImageUrl;
    }

    public long getBorrowCount() {
        return borrowCount;
    }

    public void setBorrowCount(long borrowCount) {
        this.borrowCount = borrowCount;
    }

    public long getTotalCopies() {
        return totalCopies;
    }

    public void setTotalCopies(long totalCopies) {
        this.totalCopies = totalCopies;
    }

    public long getAvailableCopies() {
        return availableCopies;
    }

    public void setAvailableCopies(long availableCopies) {
        this.availableCopies = availableCopies;
    }

    public long getBorrowedCopies() {
        return borrowedCopies;
    }

    public void setBorrowedCopies(long borrowedCopies) {
        this.borrowedCopies = borrowedCopies;
    }

    public long getReservedCopies() {
        return reservedCopies;
    }

    public void setReservedCopies(long reservedCopies) {
        this.reservedCopies = reservedCopies;
    }
}
