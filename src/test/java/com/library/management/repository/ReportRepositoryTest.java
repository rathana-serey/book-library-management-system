package com.library.management.repository;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

@SpringBootTest
class ReportRepositoryTest {

    @Autowired
    private BorrowingRepository borrowingRepository;

    @Test
    void reportQueriesExecuteAgainstDatabase() {
        assertDoesNotThrow(() ->
            borrowingRepository.getBorrowingTrend(null, null)
        );
        assertDoesNotThrow(() ->
            borrowingRepository.getTopBooks(null, null, 5)
        );
        assertDoesNotThrow(() ->
            borrowingRepository.getMemberActivity(null, null, 5)
        );
    }
}
