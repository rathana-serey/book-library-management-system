
package com.library.management.service.impl;

import com.library.management.dto.response.FineResponse;
import com.library.management.entity.Fine;
import com.library.management.enums.FineStatus;
import com.library.management.exception.ResourceNotFoundException;
import com.library.management.repository.FineRepository;
import com.library.management.service.FineService;
import com.library.management.service.StaffActivityService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional
public class FineServiceImpl implements FineService {

    private final FineRepository fineRepository;
    private final StaffActivityService staffActivityService;

    public FineServiceImpl(
            FineRepository fineRepository,
            StaffActivityService staffActivityService
    ) {
        this.fineRepository = fineRepository;
        this.staffActivityService = staffActivityService;
    }

    @Override
    public FineResponse getFineById(Long id) {
        Fine fine = fineRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Fine not found with id: " + id
                        )
                );

        return convertToResponse(fine);
    }

    @Override
    public List<FineResponse> getAllFines() {
        return fineRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    @Override
    public List<FineResponse> getFinesByStatus(FineStatus status) {
        return fineRepository.findByStatus(status)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    @Override
    public List<FineResponse> getFinesByMember(Long memberId) {
        return fineRepository.findByBorrowingMemberId(memberId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    @Override
    public FineResponse payFine(Long id) {
        Fine fine = fineRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Fine not found with id: " + id
                        )
                );

        if (fine.getStatus() == FineStatus.PAID) {
            throw new IllegalStateException(
                    "Fine has already been paid."
            );
        }

        fine.setStatus(FineStatus.PAID);
        fine.setPaidAt(LocalDateTime.now());

        Fine savedFine = fineRepository.save(fine);
        staffActivityService.record(
                "FINE_PAID",
                "FINE",
                savedFine.getId(),
                "Marked fine for borrowing " + savedFine.getBorrowing().getBorrowingCode()
                        + " as paid; amount " + savedFine.getAmount() + "."
        );

        return convertToResponse(savedFine);
    }

    private FineResponse convertToResponse(Fine fine) {

        FineResponse response = new FineResponse();

        response.setId(fine.getId());
        response.setBorrowingId(fine.getBorrowing().getId());
        response.setBorrowingCode(
                fine.getBorrowing().getBorrowingCode()
        );
        response.setAmount(fine.getAmount());
        response.setOverdueDays(fine.getOverdueDays());
        response.setStatus(fine.getStatus());
        response.setCreatedAt(fine.getCreatedAt());
        response.setPaidAt(fine.getPaidAt());

        return response;
    }
}
