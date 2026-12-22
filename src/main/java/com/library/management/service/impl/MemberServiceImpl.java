
package com.library.management.service.impl;

import com.library.management.dto.request.MemberRequest;
import com.library.management.dto.request.RegisterRequest;
import com.library.management.dto.response.MemberResponse;
import com.library.management.entity.Member;
import com.library.management.entity.Borrowing;
import com.library.management.entity.User;
import com.library.management.enums.MemberStatus;
import com.library.management.enums.Role;
import com.library.management.repository.MemberRepository;
import com.library.management.repository.UserRepository;
import com.library.management.repository.BorrowingRepository;
import com.library.management.repository.FineRepository;
import com.library.management.enums.BorrowingStatus;
import com.library.management.enums.FineStatus;
import com.library.management.service.MemberService;
import com.library.management.service.UserService;
import com.library.management.service.StaffActivityService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.ArrayList;
import java.util.Objects;



@Service
@Transactional
public class MemberServiceImpl implements MemberService {

    private final MemberRepository memberRepository;
    private final UserRepository userRepository;
    private final UserService userService;
    private final StaffActivityService staffActivityService;
    private final BorrowingRepository borrowingRepository;
    private final FineRepository fineRepository;

    public MemberServiceImpl(
            MemberRepository memberRepository,
            UserRepository userRepository,
            UserService userService,
            StaffActivityService staffActivityService,
            BorrowingRepository borrowingRepository,
            FineRepository fineRepository) {

        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.userService = userService;
        this.staffActivityService = staffActivityService;
        this.borrowingRepository = borrowingRepository;
        this.fineRepository = fineRepository;
    }


    @Override
    public MemberResponse registerMember(RegisterRequest request) {

        User user = userService.createUser(
            request.getFullName().trim(),
            request.getEmail().trim().toLowerCase(),
            request.getPassword(),
            Role.MEMBER
        );

        Member member = new Member();

        member.setMemberCode(generateMemberCode());
        member.setUser(user);
        member.setMembershipDate(LocalDate.now());
        member.setStatus(MemberStatus.ACTIVE);

        LocalDateTime now = LocalDateTime.now();

        member.setCreatedAt(now);
        member.setUpdatedAt(now);

        Member savedMember = memberRepository.save(member);

        return mapToResponse(savedMember);
    }


    @Override
    public MemberResponse createMember(MemberRequest request) {

        // Generate a temporary random password.
        String temporaryPassword =
            UUID.randomUUID().toString();

        User user = userService.createUser(
            request.getFullName().trim(),
            request.getEmail().trim().toLowerCase(),
            temporaryPassword,
            Role.MEMBER
        );

        Member member = new Member();

        member.setMemberCode(generateMemberCode());
        member.setUser(user);
        member.setPhone(request.getPhone());
        member.setAddress(request.getAddress());
        member.setMembershipDate(LocalDate.now());
        member.setStatus(MemberStatus.ACTIVE);

        LocalDateTime now = LocalDateTime.now();

        member.setCreatedAt(now);
        member.setUpdatedAt(now);

        Member savedMember = memberRepository.save(member);

        staffActivityService.record(
                "MEMBER_CREATED",
                "MEMBER",
                savedMember.getId(),
                "Created member " + savedMember.getMemberCode()
                        + " for " + savedMember.getUser().getEmail() + "."
        );

        return mapToResponse(savedMember);
    }


    @Override
    @Transactional(readOnly = true)
    public List<MemberResponse> getAllMembers() {

        return memberRepository.findAll()
            .stream()
            .map(this::mapToResponse)
            .toList();
    }



    @Override
    @Transactional(readOnly = true)
    public MemberResponse getMemberById(Long id) {

        Member member = memberRepository.findById(id)
            .orElseThrow(() ->
                new RuntimeException("Member not found.")
            );

        return mapToResponse(member);
    }


    @Override
    public MemberResponse updateMember(
            Long id,
            MemberRequest request) {

        Member member = memberRepository.findById(id)
            .orElseThrow(() ->
                new RuntimeException("Member not found.")
            );

        User user = member.getUser();

        String email = request.getEmail()
            .trim()
            .toLowerCase();
        String fullName = request.getFullName().trim();
        List<String> changedFields = new ArrayList<>();
        if (!Objects.equals(user.getFullName(), fullName)) changedFields.add("name");
        if (!Objects.equals(user.getEmail(), email)) changedFields.add("email");
        if (!Objects.equals(member.getPhone(), request.getPhone())) changedFields.add("phone");
        if (!Objects.equals(member.getAddress(), request.getAddress())) changedFields.add("address");

        if (userRepository.existsByEmailAndIdNot(
                email, user.getId())) {

            throw new IllegalArgumentException(
                "Email already exists."
            );
        }

        user.setFullName(fullName);
        user.setEmail(email);
        user.setUpdatedAt(LocalDateTime.now());

        member.setPhone(request.getPhone());
        member.setAddress(request.getAddress());
        member.setUpdatedAt(LocalDateTime.now());

        userRepository.save(user);

        Member updatedMember = memberRepository.save(member);

        if (!changedFields.isEmpty()) {
            staffActivityService.record(
                    "MEMBER_UPDATED",
                    "MEMBER",
                    updatedMember.getId(),
                    "Updated member " + updatedMember.getMemberCode()
                            + "; changed fields: " + String.join(", ", changedFields) + "."
            );
        }

        return mapToResponse(updatedMember);
    }

    @Override
    public void deleteMember(Long id) {

        Member member = memberRepository.findById(id)
            .orElseThrow(() ->
                new RuntimeException("Member not found.")
            );

        User user = member.getUser();

        List<Borrowing> borrowings = borrowingRepository.findByMemberId(id);
        long activeBorrowings = borrowings.stream()
            .filter(borrowing -> borrowing.getStatus() == BorrowingStatus.BORROWED)
            .count();
        boolean hasUnpaidFine = fineRepository.findByBorrowingMemberId(id)
            .stream().anyMatch(fine -> fine.getStatus() == FineStatus.UNPAID);

        if (!borrowings.isEmpty() || hasUnpaidFine) {
            StringBuilder reason = new StringBuilder("Cannot delete this member: ");
            if (activeBorrowings > 0) {
                reason.append(activeBorrowings)
                    .append(" active borrowing(s) must be returned");
            } else if (!borrowings.isEmpty()) {
                reason.append("borrowing history must be retained");
            }
            if (!borrowings.isEmpty() && hasUnpaidFine) {
                reason.append(" and ");
            }
            if (hasUnpaidFine) {
                reason.append("unpaid fine(s) must be paid");
            }
            reason.append(" first.");
            throw new IllegalStateException(reason.toString());
        }

        memberRepository.delete(member);
        userRepository.delete(user);
        staffActivityService.record(
                "MEMBER_DELETED",
                "MEMBER",
                member.getId(),
                "Deleted member " + member.getMemberCode() + "."
        );
    }


    @Override
    @Transactional(readOnly = true)
    public List<MemberResponse> searchMembers(String keyword) {

        String search = keyword.trim();

        return memberRepository
            .findByMemberCodeContainingIgnoreCaseOrUserFullNameContainingIgnoreCaseOrUserEmailContainingIgnoreCase(
                search, search, search
            )
            .stream()
            .map(this::mapToResponse)
            .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public MemberResponse getMemberByEmail(String email) {
        Member member = memberRepository.findByUserEmail(email)
            .orElseThrow(() ->
                new IllegalArgumentException("Member profile not found.")
            );

        return mapToResponse(member);
    }


    private String generateMemberCode() {

        String memberCode;

        do {
            memberCode = "MEM-" +
                UUID.randomUUID()
                    .toString()
                    .substring(0, 8)
                    .toUpperCase();

        } while (memberRepository.existsByMemberCode(memberCode));

        return memberCode;
    }


    private MemberResponse mapToResponse(Member member) {

        MemberResponse response = new MemberResponse();

        response.setId(member.getId());
        response.setMemberCode(member.getMemberCode());

        response.setUserId(member.getUser().getId());
        response.setFullName(member.getUser().getFullName());
        response.setEmail(member.getUser().getEmail());

        response.setPhone(member.getPhone());
        response.setAddress(member.getAddress());

        response.setMembershipDate(member.getMembershipDate());
        response.setStatus(member.getStatus());

        response.setCreatedAt(member.getCreatedAt());
        response.setUpdatedAt(member.getUpdatedAt());

        return response;
    }





}
