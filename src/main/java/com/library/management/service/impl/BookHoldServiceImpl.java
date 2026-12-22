package com.library.management.service.impl;

import com.library.management.dto.response.BookHoldResponse;
import com.library.management.entity.Book;
import com.library.management.entity.BookHold;
import com.library.management.entity.Member;
import com.library.management.enums.BookHoldStatus;
import com.library.management.enums.MemberStatus;
import com.library.management.repository.BookHoldRepository;
import com.library.management.repository.BookRepository;
import com.library.management.repository.MemberRepository;
import com.library.management.service.BookHoldService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

import com.library.management.entity.Borrowing;
import com.library.management.enums.BorrowingStatus;
import com.library.management.enums.NotificationType;
import com.library.management.repository.BorrowingRepository;
import com.library.management.service.MemberNotificationService;
import com.library.management.service.StaffActivityService;

import org.springframework.scheduling.annotation.Scheduled;

import java.time.LocalDate;
import java.util.UUID;

@Service
@Transactional
public class BookHoldServiceImpl implements BookHoldService {

    private final BookHoldRepository holdRepository;
    private final BookRepository bookRepository;
    private final MemberRepository memberRepository;
    private final BorrowingRepository borrowingRepository;
    private final MemberNotificationService notificationService;
    private final StaffActivityService staffActivityService;

    public BookHoldServiceImpl(
            BookHoldRepository holdRepository,
            BookRepository bookRepository,
            MemberRepository memberRepository,
            BorrowingRepository borrowingRepository,
            MemberNotificationService notificationService,
            StaffActivityService staffActivityService
    ) {
        this.holdRepository = holdRepository;
        this.bookRepository = bookRepository;
        this.memberRepository = memberRepository;
        this.borrowingRepository = borrowingRepository;
        this.notificationService = notificationService;
        this.staffActivityService = staffActivityService;
    }

    @Override
    public BookHoldResponse placeHold(Long memberId, Long bookId) {
        Member member = memberRepository.findById(memberId)
                .orElseThrow(() -> new IllegalArgumentException("Member not found."));

        if (member.getStatus() != MemberStatus.ACTIVE) {
            throw new IllegalStateException("Only active members can place a hold.");
        }

        // Lock the book so concurrent requests cannot both pass availability checks.
        Book book = bookRepository.findByIdForUpdate(bookId)
                .orElseThrow(() -> new IllegalArgumentException("Book not found."));

        if (book.getAvailableCopies() > 0) {
            throw new IllegalStateException(
                    "This book is available. Borrow it instead of joining the hold queue."
            );
        }

        boolean alreadyHasActiveHold = holdRepository.existsActiveHold(
                memberId,
                bookId,
                List.of(BookHoldStatus.WAITING, BookHoldStatus.READY_FOR_PICKUP)
        );

        if (alreadyHasActiveHold) {
            throw new IllegalStateException(
                    "You already have an active hold for this book."
            );
        }

        BookHold hold = new BookHold();
        hold.setMember(member);
        hold.setBook(book);
        hold.setStatus(BookHoldStatus.WAITING);
        hold.setRequestedAt(LocalDateTime.now());

        return mapToResponse(holdRepository.save(hold));
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookHoldResponse> getMyHolds(Long memberId) {
        if (!memberRepository.existsById(memberId)) {
            throw new IllegalArgumentException("Member not found.");
        }

        List<BookHold> memberHolds =
                holdRepository.findByMemberIdOrderByRequestedAtDesc(memberId);
        return memberHolds.stream().map(hold -> {
            BookHoldResponse response = mapToResponse(hold);
            if (hold.getStatus() == BookHoldStatus.WAITING) {
                List<BookHold> queue =
                        holdRepository.findByBookIdAndStatusOrderByRequestedAtAscIdAsc(
                                hold.getBook().getId(), BookHoldStatus.WAITING
                        );
                for (int index = 0; index < queue.size(); index++) {
                    if (queue.get(index).getId().equals(hold.getId())) {
                        response.setQueuePosition(index + 1);
                        break;
                    }
                }
            }
            return response;
        }).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookHoldResponse> getWaitingQueue(Long bookId) {
        if (!bookRepository.existsById(bookId)) {
            throw new IllegalArgumentException("Book not found.");
        }

        return mapQueue(
                holdRepository.findByBookIdAndStatusOrderByRequestedAtAscIdAsc(
                        bookId, BookHoldStatus.WAITING
                )
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookHoldResponse> getReadyHolds(Long bookId) {
        if (!bookRepository.existsById(bookId)) {
            throw new IllegalArgumentException("Book not found.");
        }
        return holdRepository.findByBookIdAndStatusOrderByRequestedAtAscIdAsc(
                        bookId, BookHoldStatus.READY_FOR_PICKUP
                ).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookHoldResponse> getAllWaitingHolds() {
        return mapQueue(
                holdRepository.findByStatusOrderByRequestedAtAscIdAsc(
                        BookHoldStatus.WAITING
                )
        );
    }

    @Override
    public BookHoldResponse markReadyForPickup(Long holdId) {
        BookHold hold = holdRepository.findByIdForUpdate(holdId)
                .orElseThrow(() -> new IllegalArgumentException("Hold not found."));

        if (hold.getStatus() != BookHoldStatus.WAITING) {
            throw new IllegalStateException("Only waiting holds can be marked ready.");
        }

        // Serialize ready actions for this title and protect the final copy.
        Book book = bookRepository.findByIdForUpdate(hold.getBook().getId())
                .orElseThrow(() -> new IllegalArgumentException("Book not found."));

        List<BookHold> queue =
                holdRepository.findByBookIdAndStatusOrderByRequestedAtAscIdAsc(
                        book.getId(), BookHoldStatus.WAITING
                );

        if (queue.isEmpty() || !queue.get(0).getId().equals(hold.getId())) {
            throw new IllegalStateException(
                    "Only the first member in the waiting queue can be marked ready."
            );
        }

        if (book.getAvailableCopies() == null || book.getAvailableCopies() <= 0) {
            throw new IllegalStateException(
                    "No copy is available to reserve for pickup."
            );
        }

        // Reserve this copy so normal borrowing cannot take it.
        book.setAvailableCopies(book.getAvailableCopies() - 1);
        bookRepository.save(book);

        hold.setStatus(BookHoldStatus.READY_FOR_PICKUP);
        hold.setReadyAt(LocalDateTime.now());
        hold.setPickupExpiresAt(LocalDateTime.now().plusDays(3));

        BookHold readyHold = holdRepository.save(hold);
        notificationService.createIfAbsent(
                readyHold.getMember(),
                NotificationType.HOLD_READY,
                "Reserved book ready for pickup",
                "“" + readyHold.getBook().getTitle()
                        + "” is ready for pickup before "
                        + readyHold.getPickupExpiresAt() + ".",
                "/books/" + readyHold.getBook().getId(),
                "HOLD_READY:" + readyHold.getId()
        );
        staffActivityService.record(
                "HOLD_MARKED_READY",
                "BOOK_HOLD",
                readyHold.getId(),
                "Reserved “" + readyHold.getBook().getTitle() + "” for member "
                        + readyHold.getMember().getMemberCode()
                        + "; pickup expires " + readyHold.getPickupExpiresAt() + "."
        );
        return mapToResponse(readyHold);
    }

    @Override
    public BookHoldResponse cancelHold(Long holdId, Long requestingMemberId) {
        BookHold hold = holdRepository.findByIdForUpdate(holdId)
                .orElseThrow(() -> new IllegalArgumentException("Hold not found."));

        // A supplied member id means this is a member cancelling their own hold.
        // Staff endpoints should pass null after authorization.
        if (requestingMemberId != null
                && !requestingMemberId.equals(hold.getMember().getId())) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "You can only cancel your own holds."
            );
        }

        if (hold.getStatus() != BookHoldStatus.WAITING
                && hold.getStatus() != BookHoldStatus.READY_FOR_PICKUP) {
            throw new IllegalStateException("This hold can no longer be cancelled.");
        }

        if (hold.getStatus() == BookHoldStatus.READY_FOR_PICKUP) {
            Book book = bookRepository.findByIdForUpdate(hold.getBook().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Book not found."));

            int availableCopies = book.getAvailableCopies() == null
                    ? 0
                    : book.getAvailableCopies();

            book.setAvailableCopies(
                    Math.min(book.getTotalCopies(), availableCopies + 1)
            );
            bookRepository.save(book);
        }

        hold.setStatus(BookHoldStatus.CANCELLED);
        hold.setCancelledAt(LocalDateTime.now());

        if (requestingMemberId == null) {
            staffActivityService.record(
                    "HOLD_CANCELLED",
                    "BOOK_HOLD",
                    hold.getId(),
                    "Staff cancelled hold " + hold.getId() + " for book “"
                            + hold.getBook().getTitle() + "”."
            );
        }

        return mapToResponse(holdRepository.save(hold));
    }

    @Override
    public BookHoldResponse checkoutReadyHold(Long holdId, LocalDate dueDate) {
        BookHold hold = holdRepository.findByIdForUpdate(holdId)
                .orElseThrow(() -> new IllegalArgumentException("Hold not found."));

        if (hold.getStatus() != BookHoldStatus.READY_FOR_PICKUP) {
            throw new IllegalStateException(
                    "Only holds marked ready for pickup can be checked out."
            );
        }

        if (dueDate == null || !dueDate.isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("Due date must be a future date.");
        }

        Member member = hold.getMember();
        if (member.getStatus() != MemberStatus.ACTIVE) {
            throw new IllegalStateException("This member is not active.");
        }

        Borrowing borrowing = new Borrowing();
        borrowing.setBorrowingCode(generateBorrowingCode());
        borrowing.setMember(member);
        borrowing.setBook(hold.getBook());
        borrowing.setBorrowingDate(LocalDate.now());
        borrowing.setDueDate(dueDate);
        borrowing.setStatus(BorrowingStatus.BORROWED);
        borrowing.setCreatedAt(LocalDateTime.now());
        borrowing.setUpdatedAt(LocalDateTime.now());

        // Do not decrement book.availableCopies here.
        // The copy was already reserved in markReadyForPickup().
        Borrowing savedBorrowing = borrowingRepository.save(borrowing);
        staffActivityService.record(
                "BORROWING_CREATED",
                "BORROWING",
                savedBorrowing.getId(),
                "Checked out ready hold " + hold.getId() + " as borrowing "
                        + savedBorrowing.getBorrowingCode() + "."
        );

        hold.setBorrowing(savedBorrowing);
        hold.setStatus(BookHoldStatus.FULFILLED);
        hold.setFulfilledAt(LocalDateTime.now());

        return mapToResponse(holdRepository.save(hold));
    }

    private String generateBorrowingCode() {
        String code;

        do {
            code = "BRW-" + UUID.randomUUID()
                    .toString()
                    .substring(0, 8)
                    .toUpperCase();
        } while (borrowingRepository.existsByBorrowingCode(code));

        return code;
    }

    private List<BookHoldResponse> mapQueue(List<BookHold> queue) {
        return java.util.stream.IntStream.range(0, queue.size())
                .mapToObj(index -> {
                    BookHoldResponse response = mapToResponse(queue.get(index));
                    response.setQueuePosition(index + 1);
                    return response;
                })
                .toList();
    }

    private BookHoldResponse mapToResponse(BookHold hold) {
        BookHoldResponse response = new BookHoldResponse();
        response.setId(hold.getId());

        response.setMemberId(hold.getMember().getId());
        response.setMemberCode(hold.getMember().getMemberCode());
        response.setMemberName(hold.getMember().getUser().getFullName());

        response.setBookId(hold.getBook().getId());
        response.setBookTitle(hold.getBook().getTitle());

        response.setStatus(hold.getStatus());
        response.setRequestedAt(hold.getRequestedAt());
        response.setReadyAt(hold.getReadyAt());
        response.setFulfilledAt(hold.getFulfilledAt());
        response.setCancelledAt(hold.getCancelledAt());

        response.setPickupExpiresAt(hold.getPickupExpiresAt());
        response.setExpiredAt(hold.getExpiredAt());
        if (hold.getBorrowing() != null) {
            response.setBorrowingId(hold.getBorrowing().getId());
            response.setBorrowingCode(hold.getBorrowing().getBorrowingCode());
        }

        return response;
    }

    @Scheduled(fixedDelayString = "${library.holds.expiry-check-ms:60000}")
    public void expireReadyHolds() {
        LocalDateTime now = LocalDateTime.now();

        List<BookHold> expiredCandidates =
                holdRepository.findByStatusAndPickupExpiresAtBefore(
                        BookHoldStatus.READY_FOR_PICKUP,
                        now
                );

        for (BookHold candidate : expiredCandidates) {
            BookHold hold = holdRepository.findByIdForUpdate(candidate.getId())
                    .orElse(null);

            if (hold == null
                    || hold.getStatus() != BookHoldStatus.READY_FOR_PICKUP
                    || hold.getPickupExpiresAt() == null
                    || !hold.getPickupExpiresAt().isBefore(now)) {
                continue;
            }

            Book book = bookRepository.findByIdForUpdate(hold.getBook().getId())
                    .orElse(null);

            if (book == null) {
                continue;
            }

            int available = book.getAvailableCopies() == null
                    ? 0
                    : book.getAvailableCopies();

            book.setAvailableCopies(
                    Math.min(book.getTotalCopies(), available + 1)
            );
            bookRepository.save(book);

            hold.setStatus(BookHoldStatus.EXPIRED);
            hold.setExpiredAt(now);
            holdRepository.save(hold);
        }
    }

    
}
