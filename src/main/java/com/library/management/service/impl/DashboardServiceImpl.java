
package com.library.management.service.impl;

import com.library.management.dto.response.DashboardResponse;
import com.library.management.enums.BorrowingStatus;
import com.library.management.enums.FineStatus;
import com.library.management.repository.BookRepository;
import com.library.management.repository.MemberRepository;
import com.library.management.repository.BorrowingRepository;
import com.library.management.repository.FineRepository;
import com.library.management.service.DashboardService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
@Transactional(readOnly = true)
public class DashboardServiceImpl implements DashboardService {

    private final BookRepository bookRepository;
    private final MemberRepository memberRepository;
    private final BorrowingRepository borrowingRepository;
    private final FineRepository fineRepository;

    public DashboardServiceImpl(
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
    public DashboardResponse getDashboardSummary() {

        DashboardResponse response = new DashboardResponse();

        response.setTotalBooks(bookRepository.count());

        response.setTotalMembers(memberRepository.count());

        response.setActiveBorrowings(
                borrowingRepository.countByStatusAndDueDateGreaterThanEqual(
                        BorrowingStatus.BORROWED, LocalDate.now())
        );

        response.setOverdueBooks(
                borrowingRepository.countByStatusAndDueDateLessThan(
                        BorrowingStatus.BORROWED,
                        LocalDate.now()
                )
        );

        response.setUnpaidFineAmount(
                fineRepository.getTotalAmountByStatus(FineStatus.UNPAID)
        );

        return response;
    }
}
