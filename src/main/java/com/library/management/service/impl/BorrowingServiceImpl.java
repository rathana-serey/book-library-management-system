
package com.library.management.service.impl;


import com.library.management.entity.Borrowing;
import com.library.management.entity.Book;
import com.library.management.entity.Member;

import com.library.management.enums.BorrowingStatus;
import com.library.management.enums.MemberStatus;

import com.library.management.dto.request.BorrowingRequest;
import com.library.management.dto.response.BorrowingResponse;
import com.library.management.dto.response.BorrowingRequestResponse;
import com.library.management.entity.BorrowingRequestEntity;
import com.library.management.enums.BorrowingRequestStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

import com.library.management.service.BorrowingService;
import com.library.management.service.FinePolicy;
import com.library.management.repository.BorrowingRepository;
import com.library.management.repository.MemberRepository;
import com.library.management.repository.BookRepository;
import com.library.management.repository.BorrowingRequestRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.library.management.enums.BookHoldStatus;
import com.library.management.repository.BookHoldRepository;
import com.library.management.service.StaffActivityService;




import java.util.List;

@Service
@Transactional
public class BorrowingServiceImpl implements BorrowingService {

    private final BorrowingRepository borrowingRepository;
    private final MemberRepository memberRepository;
    private final BookRepository bookRepository;
    private final BorrowingRequestRepository borrowingRequestRepository;
    private final BookHoldRepository bookHoldRepository;
    private final StaffActivityService staffActivityService;

    public BorrowingServiceImpl(
            BorrowingRepository borrowingRepository,
            MemberRepository memberRepository,
            BookRepository bookRepository,
            BorrowingRequestRepository borrowingRequestRepository,
            BookHoldRepository bookHoldRepository,
            StaffActivityService staffActivityService) {

        this.borrowingRepository = borrowingRepository;
        this.memberRepository = memberRepository;
        this.bookRepository = bookRepository;
        this.borrowingRequestRepository = borrowingRequestRepository;
        this.bookHoldRepository = bookHoldRepository;
        this.staffActivityService = staffActivityService;
    }


    @Override
    public BorrowingResponse createBorrowing(BorrowingRequest request) {
        // 1. Validate due date
        if (request.getDueDate() == null ||
                !request.getDueDate().isAfter(LocalDate.now())) {
            throw new IllegalArgumentException(
                    "Due date must be a future date."
            );
        }

        // 2. Find member
        Member member = memberRepository.findById(request.getMemberId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Member not found.")
                );

        // 3. Check member status
        if (member.getStatus() != MemberStatus.ACTIVE) {
            throw new IllegalStateException(
                    "This member is not active."
            );
        }

        // 4. Find book
        Book book = bookRepository.findByIdForUpdate(request.getBookId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Book not found.")
                );

        ensureNoWaitingHold(book.getId());

        // 5. Check available copies
        if (book.getAvailableCopies() <= 0) {
            throw new IllegalStateException(
                    "This book is currently unavailable."
            );
        }

        // 6. Create borrowing record
        Borrowing borrowing = new Borrowing();

        borrowing.setBorrowingCode(generateBorrowingCode());
        borrowing.setMember(member);
        borrowing.setBook(book);
        borrowing.setBorrowingDate(LocalDate.now());
        borrowing.setDueDate(request.getDueDate());
        borrowing.setReturnDate(null);
        borrowing.setStatus(BorrowingStatus.BORROWED);

        // 7. Update timestamps
        borrowing.setCreatedAt(LocalDateTime.now());
        borrowing.setUpdatedAt(LocalDateTime.now());

        // 8. Decrease available book copies
        book.setAvailableCopies(book.getAvailableCopies() - 1);

        bookRepository.save(book);

        // 9. Save borrowing record
        Borrowing savedBorrowing = borrowingRepository.save(borrowing);
        staffActivityService.record(
                "BORROWING_CREATED",
                "BORROWING",
                savedBorrowing.getId(),
                "Created borrowing " + savedBorrowing.getBorrowingCode()
                        + " for member " + member.getMemberCode()
                        + " and book “" + book.getTitle() + "”."
        );

        // 10. Return response
        return mapToResponse(savedBorrowing);

    }

    @Override
    public BorrowingRequestResponse submitBorrowingRequest(Long memberId, BorrowingRequest request) {
        validateFutureDueDate(request.getDueDate(), "Due date must be a future date.");
        Member member = memberRepository.findById(memberId)
                .orElseThrow(() -> new IllegalArgumentException("Member not found."));
        if (member.getStatus() != MemberStatus.ACTIVE) {
            throw new IllegalStateException("This member is not active.");
        }
        Book book = bookRepository.findByIdForUpdate(request.getBookId())
                .orElseThrow(() -> new IllegalArgumentException("Book not found."));
        ensureNoWaitingHold(book.getId());
        if (book.getAvailableCopies() <= 0) {
            throw new IllegalStateException("This book is currently unavailable.");
        }
        if (borrowingRequestRepository.existsByMemberIdAndBookIdAndStatus(
                memberId, book.getId(), BorrowingRequestStatus.PENDING)) {
            throw new IllegalStateException("You already have a pending request for this book.");
        }
        BorrowingRequestEntity entity = new BorrowingRequestEntity();
        entity.setMember(member);
        entity.setBook(book);
        entity.setRequestedDueDate(request.getDueDate());
        entity.setStatus(BorrowingRequestStatus.PENDING);
        entity.setRequestedAt(LocalDateTime.now());
        return mapToRequestResponse(borrowingRequestRepository.save(entity));
    }

    @Override
    @Transactional(readOnly = true)
    public List<BorrowingRequestResponse> getBorrowingRequestsByMember(Long memberId) {
        if (!memberRepository.existsById(memberId)) throw new IllegalArgumentException("Member not found.");
        return borrowingRequestRepository.findByMemberIdOrderByRequestedAtDesc(memberId)
                .stream().map(this::mapToRequestResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<BorrowingRequestResponse> getPendingBorrowingRequests() {
        return borrowingRequestRepository.findByStatusOrderByRequestedAtAsc(BorrowingRequestStatus.PENDING)
                .stream().map(this::mapToRequestResponse).toList();
    }

    @Override
    public BorrowingResponse approveBorrowingRequest(Long requestId) {
        BorrowingRequestEntity request = borrowingRequestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new IllegalArgumentException("Borrowing request not found."));
        if (request.getStatus() != BorrowingRequestStatus.PENDING) {
            throw new IllegalStateException("This borrowing request has already been reviewed.");
        }
        if (request.getRequestedDueDate() == null || !request.getRequestedDueDate().isAfter(LocalDate.now())) {
            throw new IllegalStateException("The requested due date has passed. Ask the member to submit a new request.");
        }
        Member member = request.getMember();
        if (member.getStatus() != MemberStatus.ACTIVE) {
            throw new IllegalStateException("This member is not active.");
        }
        Book book = bookRepository.findByIdForUpdate(request.getBook().getId())
                .orElseThrow(() -> new IllegalArgumentException("Book not found."));
        ensureNoWaitingHold(book.getId());
        if (book.getAvailableCopies() <= 0) {
            throw new IllegalStateException("This book is no longer available. The request remains pending.");
        }
        Borrowing borrowing = new Borrowing();
        borrowing.setBorrowingCode(generateBorrowingCode());
        borrowing.setMember(member);
        borrowing.setBook(book);
        borrowing.setBorrowingDate(LocalDate.now());
        borrowing.setDueDate(request.getRequestedDueDate());
        borrowing.setStatus(BorrowingStatus.BORROWED);
        borrowing.setCreatedAt(LocalDateTime.now());
        borrowing.setUpdatedAt(LocalDateTime.now());
        book.setAvailableCopies(book.getAvailableCopies() - 1);
        bookRepository.save(book);
        Borrowing saved = borrowingRepository.save(borrowing);
        staffActivityService.record(
                "BORROWING_CREATED",
                "BORROWING",
                saved.getId(),
                "Created borrowing " + saved.getBorrowingCode()
                        + " by approving request for member " + member.getMemberCode()
                        + " and book “" + book.getTitle() + "”."
        );
        request.setStatus(BorrowingRequestStatus.APPROVED);
        request.setApprovedBorrowing(saved);
        request.setReviewedAt(LocalDateTime.now());
        borrowingRequestRepository.save(request);
        return mapToResponse(saved);
    }

    @Override
    public BorrowingRequestResponse rejectBorrowingRequest(Long requestId) {
        BorrowingRequestEntity request = borrowingRequestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new IllegalArgumentException("Borrowing request not found."));
        if (request.getStatus() != BorrowingRequestStatus.PENDING) {
            throw new IllegalStateException("This borrowing request has already been reviewed.");
        }
        request.setStatus(BorrowingRequestStatus.REJECTED);
        request.setReviewedAt(LocalDateTime.now());
        return mapToRequestResponse(borrowingRequestRepository.save(request));
    }

    private void validateFutureDueDate(LocalDate dueDate, String message) {
        if (dueDate == null || !dueDate.isAfter(LocalDate.now())) throw new IllegalArgumentException(message);
    }

    private BorrowingRequestResponse mapToRequestResponse(BorrowingRequestEntity request) {
        BorrowingRequestResponse response = new BorrowingRequestResponse();
        response.setId(request.getId());
        response.setMemberId(request.getMember().getId());
        response.setMemberCode(request.getMember().getMemberCode());
        response.setMemberName(request.getMember().getUser().getFullName());
        response.setBookId(request.getBook().getId());
        response.setBookTitle(request.getBook().getTitle());
        response.setRequestedDueDate(request.getRequestedDueDate());
        response.setStatus(request.getStatus());
        response.setRequestedAt(request.getRequestedAt());
        response.setReviewedAt(request.getReviewedAt());
        if (request.getApprovedBorrowing() != null) {
            response.setApprovedBorrowingId(request.getApprovedBorrowing().getId());
            response.setApprovedBorrowingCode(request.getApprovedBorrowing().getBorrowingCode());
        }
        return response;
    }


    private String generateBorrowingCode() {

        String borrowingCode;

        do {
            borrowingCode = "BRW-" +
                    UUID.randomUUID()
                            .toString()
                            .substring(0, 8)
                            .toUpperCase();

        } while (borrowingRepository.existsByBorrowingCode(borrowingCode));

        return borrowingCode;
    }


    private BorrowingResponse mapToResponse(Borrowing borrowing) {

        BorrowingResponse response = new BorrowingResponse();

        // Borrowing information
        response.setId(borrowing.getId());
        response.setBorrowingCode(borrowing.getBorrowingCode());

        // Member information
        response.setMemberId(borrowing.getMember().getId());
        response.setMemberCode(borrowing.getMember().getMemberCode());
        response.setMemberName(
                borrowing.getMember().getUser().getFullName()
        );

        // Book information
        response.setBookId(borrowing.getBook().getId());
        response.setBookTitle(borrowing.getBook().getTitle());

        // Borrowing dates
        response.setBorrowingDate(borrowing.getBorrowingDate());
        response.setDueDate(borrowing.getDueDate());
        response.setReturnDate(borrowing.getReturnDate());

        response.setStatus(getDisplayStatus(borrowing));
        response.setFineRatePerDay(FinePolicy.DAILY_RATE);

        // Timestamps
        response.setCreatedAt(borrowing.getCreatedAt());
        response.setUpdatedAt(borrowing.getUpdatedAt());

        return response;
    }

    private BorrowingStatus getDisplayStatus(Borrowing borrowing) {
        if (borrowing.getStatus() == BorrowingStatus.RETURNED) {
            return BorrowingStatus.RETURNED;
        }

        if (borrowing.getStatus() != BorrowingStatus.RETURNED
                && borrowing.getDueDate() != null
                && borrowing.getDueDate().isBefore(LocalDate.now())) {
            return BorrowingStatus.OVERDUE;
        }

        return BorrowingStatus.BORROWED;
    }

    @Override
    @Transactional(readOnly = true)
    public List<BorrowingResponse> getAllBorrowings() {

        return borrowingRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }


    @Override
    @Transactional(readOnly = true)
    public BorrowingResponse getBorrowingById(Long id) {

        Borrowing borrowing = borrowingRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Borrowing record not found with ID: " + id
                        )
                );

        return mapToResponse(borrowing);
    }

    @Override
    @Transactional(readOnly = true)
    public List<BorrowingResponse> getBorrowingsByMember(Long memberId) {

        // Check whether member exists
        if (!memberRepository.existsById(memberId)) {
            throw new IllegalArgumentException("Member not found.");
        }

        return borrowingRepository.findByMemberId(memberId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }


    @Override
    @Transactional(readOnly = true)
    public List<BorrowingResponse> getBorrowingsByBook(Long bookId) {

        // Check whether book exists
        if (!bookRepository.existsById(bookId)) {
            throw new IllegalArgumentException("Book not found.");
        }

        return borrowingRepository.findByBookId(bookId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }


    @Override
    @Transactional(readOnly = true)
    public List<BorrowingResponse> searchBorrowings(String keyword) {

        if (keyword == null || keyword.trim().isEmpty()) {
            return getAllBorrowings();
        }

        String searchKeyword = keyword.trim();

        return borrowingRepository
                .findByBorrowingCodeContainingIgnoreCaseOrMemberMemberCodeContainingIgnoreCaseOrMemberUserFullNameContainingIgnoreCaseOrMemberUserEmailContainingIgnoreCaseOrBookTitleContainingIgnoreCaseOrBookIsbnContainingIgnoreCase(
                        searchKeyword,
                        searchKeyword,
                        searchKeyword,
                        searchKeyword,
                        searchKeyword,
                        searchKeyword
                )
                .stream()
                .map(this::mapToResponse)
                .toList();
    }


    @Override
    @Transactional(readOnly = true)
    public List<BorrowingResponse> getBorrowingsByStatus(String status) {

        if (status == null || status.trim().isEmpty()) {
            throw new IllegalArgumentException(
                    "Borrowing status is required."
            );
        }

        String searchStatus = status.trim().toUpperCase();

        if (searchStatus.equals("OVERDUE")) {
            return borrowingRepository.findByStatusAndDueDateBefore(
                            BorrowingStatus.BORROWED, LocalDate.now())
                    .stream()
                    .map(this::mapToResponse)
                    .toList();
        }

        BorrowingStatus borrowingStatus;

        try {
            borrowingStatus = BorrowingStatus.valueOf(searchStatus);
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException(
                    "Invalid borrowing status. Use BORROWED, RETURNED, or OVERDUE."
            );
        }

        if (borrowingStatus == BorrowingStatus.BORROWED) {
            return borrowingRepository.findAll()
                    .stream()
                    .filter(b -> getDisplayStatus(b) == BorrowingStatus.BORROWED)
                    .map(this::mapToResponse)
                    .toList();
        }

        return borrowingRepository.findByStatus(borrowingStatus)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }


    @Override
    public BorrowingResponse updateDueDate(
            Long id,
            BorrowingRequest request) {

        // 1. Find borrowing record
        Borrowing borrowing = borrowingRepository.findByIdForUpdate(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Borrowing record not found."
                        )
                );

        // 2. Check borrowing status
        if (borrowing.getStatus() == BorrowingStatus.RETURNED) {
            throw new IllegalStateException(
                    "Returned borrowings cannot have their due date updated."
            );
        }

        // 3. Validate new due date
        if (request.getDueDate() == null ||
                !request.getDueDate().isAfter(LocalDate.now())) {
            throw new IllegalArgumentException(
                    "New due date must be a future date."
            );
        }

        // 4. Update due date
        borrowing.setDueDate(request.getDueDate());
        borrowing.setStatus(BorrowingStatus.BORROWED);

        // 5. Update timestamp
        borrowing.setUpdatedAt(LocalDateTime.now());

        // 6. Save changes
        Borrowing updatedBorrowing =
                borrowingRepository.save(borrowing);

        // 7. Return response
        return mapToResponse(updatedBorrowing);
    }

    private void ensureNoWaitingHold(Long bookId) {
        if (bookHoldRepository.existsByBookIdAndStatus(
                bookId,
                BookHoldStatus.WAITING
        )) {
            throw new IllegalStateException(
                    "Members are waiting for this book. A librarian must reserve the copy for the first hold."
            );
        }
    }





}
