package com.library.management.controller;

import com.library.management.dto.response.BookReportResponse;
import com.library.management.dto.response.BorrowingReportResponse;
import com.library.management.dto.response.FineReportResponse;
import com.library.management.dto.response.MemberActivityResponse;
import com.library.management.dto.response.ReportSummaryResponse;
import com.library.management.service.ReportService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/reports")
@PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/summary")
    public ResponseEntity<ReportSummaryResponse> getSummary(
            @RequestParam(required = false) LocalDate startDate,
            @RequestParam(required = false) LocalDate endDate) {

        validateDateRange(startDate, endDate);
        return ResponseEntity.ok(
            reportService.getSummary(startDate, endDate)
        );
    }

    @GetMapping("/books")
    public ResponseEntity<BookReportResponse> getBooks() {
        return ResponseEntity.ok(reportService.getBookOverview());
    }

    @GetMapping("/borrowings")
    public ResponseEntity<List<BorrowingReportResponse>> getBorrowings(
            @RequestParam(required = false) LocalDate startDate,
            @RequestParam(required = false) LocalDate endDate) {

        validateDateRange(startDate, endDate);
        return ResponseEntity.ok(
            reportService.getBorrowingTrend(startDate, endDate)
        );
    }

    @GetMapping("/fines")
    public ResponseEntity<FineReportResponse> getFines(
            @RequestParam(required = false) LocalDate startDate,
            @RequestParam(required = false) LocalDate endDate) {

        validateDateRange(startDate, endDate);
        return ResponseEntity.ok(
            reportService.getFineReport(startDate, endDate)
        );
    }

    @GetMapping("/top-books")
    public ResponseEntity<List<BookReportResponse>> getTopBooks(
            @RequestParam(required = false) LocalDate startDate,
            @RequestParam(required = false) LocalDate endDate,
            @RequestParam(defaultValue = "5") int limit) {

        validateDateRange(startDate, endDate);
        validateLimit(limit);
        return ResponseEntity.ok(
            reportService.getTopBooks(startDate, endDate, limit)
        );
    }

    @GetMapping("/member-activity")
    public ResponseEntity<List<MemberActivityResponse>> getMemberActivity(
            @RequestParam(required = false) LocalDate startDate,
            @RequestParam(required = false) LocalDate endDate,
            @RequestParam(defaultValue = "5") int limit) {

        validateDateRange(startDate, endDate);
        validateLimit(limit);
        return ResponseEntity.ok(
            reportService.getMemberActivity(startDate, endDate, limit)
        );
    }

    private void validateDateRange(LocalDate startDate, LocalDate endDate) {
        if ((startDate == null) != (endDate == null)) {
            throw new IllegalArgumentException(
                "Both startDate and endDate are required."
            );
        }
        if (startDate != null && startDate.isAfter(endDate)) {
            throw new IllegalArgumentException(
                "startDate cannot be after endDate."
            );
        }
    }

    private void validateLimit(int limit) {
        if (limit < 1 || limit > 50) {
            throw new IllegalArgumentException(
                "Limit must be between 1 and 50."
            );
        }
    }
}
