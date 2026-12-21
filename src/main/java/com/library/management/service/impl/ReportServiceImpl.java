package com.library.management.service.impl;

import com.library.management.dto.response.BookReportResponse;
import com.library.management.dto.response.BorrowingReportResponse;
import com.library.management.dto.response.FineReportResponse;
import com.library.management.dto.response.MemberActivityResponse;
import com.library.management.dto.response.ReportSummaryResponse;
import com.library.management.enums.BorrowingStatus;
import com.library.management.enums.FineStatus;
import com.library.management.repository.BookRepository;
import com.library.management.repository.BorrowingRepository;
import com.library.management.repository.FineRepository;
import com.library.management.repository.MemberRepository;
import com.library.management.service.ReportService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class ReportServiceImpl implements ReportService {

    private final BookRepository bookRepository;
    private final MemberRepository memberRepository;
    private final BorrowingRepository borrowingRepository;
    private final FineRepository fineRepository;

    public ReportServiceImpl(
            BookRepository bookRepository,
            MemberRepository memberRepository,
            BorrowingRepository borrowingRepository,
            FineRepository fineRepository) {

        this.bookRepository = bookRepository;
        this.memberRepository = memberRepository;
        this.borrowingRepository = borrowingRepository;
        this.fineRepository = fineRepository;
    }

    @Override
    public ReportSummaryResponse getSummary(
            LocalDate startDate,
            LocalDate endDate) {

        ReportSummaryResponse response = new ReportSummaryResponse();
        response.setTotalBooks(
            startDate == null
                ? bookRepository.count()
                : bookRepository.countByCreatedAtBetween(
                    startDate.atStartOfDay(),
                    endDate.atTime(LocalTime.MAX)
                )
        );
        response.setTotalMembers(
            startDate == null
                ? memberRepository.count()
                : memberRepository.countByMembershipDateBetween(
                    startDate,
                    endDate
                )
        );
        response.setTotalBorrowings(
            startDate == null
                ? borrowingRepository.count()
                : borrowingRepository.countByBorrowingDateBetween(
                    startDate,
                    endDate
                )
        );
        response.setCurrentlyOverdue(
            borrowingRepository.countByStatusAndDueDateLessThan(
                BorrowingStatus.BORROWED,
                LocalDate.now()
            )
        );
        response.setTotalFines(
            startDate == null
                ? fineRepository.getTotalAmountByStatus(FineStatus.UNPAID)
                : fineRepository.getTotalAmountByStatusAndCreatedAtBetween(
                    FineStatus.UNPAID,
                    startDate.atStartOfDay(),
                    endDate.atTime(LocalTime.MAX)
                )
        );
        return response;
    }

    @Override
    public BookReportResponse getBookOverview() {
        long totalCopies = bookRepository.getTotalCopies();
        long availableCopies = bookRepository.getAvailableCopies();
        long borrowedCopies = Math.max(0, totalCopies - availableCopies);

        BookReportResponse response = new BookReportResponse();
        response.setTotalCopies(totalCopies);
        response.setAvailableCopies(availableCopies);
        response.setBorrowedCopies(borrowedCopies);
        response.setReservedCopies(0);
        return response;
    }

    @Override
    public List<BorrowingReportResponse> getBorrowingTrend(
            LocalDate startDate,
            LocalDate endDate) {

        return borrowingRepository.getBorrowingTrend(startDate, endDate)
            .stream()
            .map(row -> {
                BorrowingReportResponse response =
                    new BorrowingReportResponse();
                response.setPeriod(String.valueOf(row[0]));
                response.setCount(((Number) row[1]).longValue());
                return response;
            })
            .toList();
    }

    @Override
    public FineReportResponse getFineReport(
            LocalDate startDate,
            LocalDate endDate) {

        BigDecimal paidAmount = startDate == null
            ? fineRepository.getTotalAmountByStatus(FineStatus.PAID)
            : fineRepository.getTotalAmountByStatusAndCreatedAtBetween(
                FineStatus.PAID,
                startDate.atStartOfDay(),
                endDate.atTime(LocalTime.MAX)
            );
        BigDecimal unpaidAmount = startDate == null
            ? fineRepository.getTotalAmountByStatus(FineStatus.UNPAID)
            : fineRepository.getTotalAmountByStatusAndCreatedAtBetween(
                FineStatus.UNPAID,
                startDate.atStartOfDay(),
                endDate.atTime(LocalTime.MAX)
            );

        FineReportResponse response = new FineReportResponse();
        response.setPaidAmount(paidAmount);
        response.setUnpaidAmount(unpaidAmount);
        response.setTotalAmount(paidAmount.add(unpaidAmount));
        return response;
    }

    @Override
    public List<BookReportResponse> getTopBooks(
            LocalDate startDate,
            LocalDate endDate,
            int limit) {

        return borrowingRepository.getTopBooks(startDate, endDate, limit)
            .stream()
            .map(row -> {
                BookReportResponse response = new BookReportResponse();
                response.setId(((Number) row[0]).longValue());
                response.setTitle(String.valueOf(row[1]));
                response.setCoverImageUrl(
                    row[2] == null ? null : String.valueOf(row[2])
                );
                response.setBorrowCount(((Number) row[3]).longValue());
                return response;
            })
            .toList();
    }

    @Override
    public List<MemberActivityResponse> getMemberActivity(
            LocalDate startDate,
            LocalDate endDate,
            int limit) {

        return borrowingRepository.getMemberActivity(
                startDate,
                endDate,
                limit
            )
            .stream()
            .map(row -> {
                MemberActivityResponse response =
                    new MemberActivityResponse();
                response.setId(((Number) row[0]).longValue());
                response.setFullName(String.valueOf(row[1]));
                response.setBorrowCount(((Number) row[2]).longValue());
                response.setStatus(String.valueOf(row[3]));
                return response;
            })
            .toList();
    }
}
