
package com.library.management.service;

import com.library.management.dto.response.BorrowingResponse;

public interface ReturnService {

    // Process book return
    BorrowingResponse returnBook(Long borrowingId);

}
