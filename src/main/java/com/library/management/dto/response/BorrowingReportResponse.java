package com.library.management.dto.response;

public class BorrowingReportResponse {

    private String period;
    private long count;

    public String getPeriod() {
        return period;
    }

    public void setPeriod(String period) {
        this.period = period;
    }

    public long getCount() {
        return count;
    }

    public void setCount(long count) {
        this.count = count;
    }
}
