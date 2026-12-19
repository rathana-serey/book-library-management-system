
package com.library.management.service;

import com.library.management.dto.request.MemberRequest;
import com.library.management.dto.request.RegisterRequest;
import com.library.management.dto.response.MemberResponse;

import java.util.List;

public interface MemberService {

    MemberResponse registerMember(RegisterRequest request);

    MemberResponse createMember(MemberRequest request);

    List<MemberResponse> getAllMembers();

    MemberResponse getMemberById(Long id);

    MemberResponse updateMember(Long id, MemberRequest request);

    void deleteMember(Long id);

    List<MemberResponse> searchMembers(String keyword);

    MemberResponse getMemberByEmail(String email);
}
