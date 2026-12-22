package com.library.management.service.impl;

import com.library.management.dto.response.BorrowingResponse;
import com.library.management.entity.Book;
import com.library.management.entity.Borrowing;
import com.library.management.entity.Member;
import com.library.management.entity.User;
import com.library.management.enums.BorrowingStatus;
import com.library.management.repository.BookRepository;
import com.library.management.repository.BorrowingRepository;
import com.library.management.repository.BorrowingRequestRepository;
import com.library.management.repository.BookHoldRepository;
import com.library.management.service.StaffActivityService;
import com.library.management.repository.MemberRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BorrowingServiceImplTest {

    @Mock
    private BorrowingRepository borrowingRepository;

    @Mock
    private MemberRepository memberRepository;

    @Mock
    private BookRepository bookRepository;

    @Mock
    private BorrowingRequestRepository borrowingRequestRepository;

    @Mock
    private BookHoldRepository bookHoldRepository;

    @Mock
    private StaffActivityService staffActivityService;

    @InjectMocks
    private BorrowingServiceImpl borrowingService;

    @Test
    void getAllBorrowingsDisplaysPastDueActiveBorrowingAsOverdue() {
        Borrowing borrowing = borrowing(
            BorrowingStatus.BORROWED,
            LocalDate.now().minusDays(1)
        );
        when(borrowingRepository.findAll()).thenReturn(List.of(borrowing));

        List<BorrowingResponse> responses = borrowingService.getAllBorrowings();

        assertEquals(BorrowingStatus.OVERDUE, responses.get(0).getStatus());
        assertEquals(BorrowingStatus.BORROWED, borrowing.getStatus());
    }

    @Test
    void getAllBorrowingsKeepsReturnedLateBorrowingReturned() {
        Borrowing borrowing = borrowing(
            BorrowingStatus.RETURNED,
            LocalDate.now().minusDays(1)
        );
        when(borrowingRepository.findAll()).thenReturn(List.of(borrowing));

        List<BorrowingResponse> responses = borrowingService.getAllBorrowings();

        assertEquals(BorrowingStatus.RETURNED, responses.get(0).getStatus());
    }

    @Test
    void getAllBorrowingsKeepsDueTodayBorrowingBorrowed() {
        Borrowing borrowing = borrowing(BorrowingStatus.BORROWED, LocalDate.now());
        when(borrowingRepository.findAll()).thenReturn(List.of(borrowing));

        List<BorrowingResponse> responses = borrowingService.getAllBorrowings();

        assertEquals(BorrowingStatus.BORROWED, responses.get(0).getStatus());
    }

    @Test
    void getBorrowingsByStatusDoesNotIncludeOverdueLoansAsBorrowed() {
        Borrowing overdue = borrowing(
            BorrowingStatus.BORROWED,
            LocalDate.now().minusDays(1)
        );
        Borrowing current = borrowing(BorrowingStatus.BORROWED, LocalDate.now());
        when(borrowingRepository.findAll()).thenReturn(List.of(overdue, current));

        List<BorrowingResponse> responses =
            borrowingService.getBorrowingsByStatus("BORROWED");

        assertEquals(1, responses.size());
        assertEquals(BorrowingStatus.BORROWED, responses.get(0).getStatus());
    }

    private Borrowing borrowing(BorrowingStatus status, LocalDate dueDate) {
        User user = new User();
        user.setFullName("Test Member");

        Member member = new Member();
        member.setMemberCode("MEM-001");
        member.setUser(user);

        Book book = new Book();
        book.setTitle("Test Book");

        Borrowing borrowing = new Borrowing();
        borrowing.setMember(member);
        borrowing.setBook(book);
        borrowing.setStatus(status);
        borrowing.setDueDate(dueDate);
        return borrowing;
    }
}
