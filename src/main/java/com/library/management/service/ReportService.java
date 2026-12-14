package com.library.management.service;

import com.library.management.dto.response.BookReportResponse;
import com.library.management.dto.response.BorrowingReportResponse;
import com.library.management.dto.response.FineReportResponse;
import com.library.management.dto.response.MemberActivityResponse;
import com.library.management.dto.response.ReportSummaryResponse;

import java.time.LocalDate;
import java.util.List;

public interface ReportService {

    ReportSummaryResponse getSummary(LocalDate startDate, LocalDate endDate);

    BookReportResponse getBookOverview();

    List<BorrowingReportResponse> getBorrowingTrend(
        LocalDate startDate,
        LocalDate endDate
    );

    FineReportResponse getFineReport(
        LocalDate startDate,
        LocalDate endDate
    );

    List<BookReportResponse> getTopBooks(
        LocalDate startDate,
        LocalDate endDate,
        int limit
    );

    List<MemberActivityResponse> getMemberActivity(
        LocalDate startDate,
        LocalDate endDate,
        int limit
    );
}
