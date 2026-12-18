package com.library.management.service;

import com.library.management.dto.response.FineResponse;
import com.library.management.enums.FineStatus;

import java.util.List;

public interface FineService {

    FineResponse getFineById(Long id);

    List<FineResponse> getAllFines();

    List<FineResponse> getFinesByStatus(FineStatus status);

    List<FineResponse> getFinesByMember(Long memberId);

    FineResponse payFine(Long id);
}