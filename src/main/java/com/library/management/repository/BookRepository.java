
package com.library.management.repository;

import com.library.management.entity.Book;
import jakarta.persistence.LockModeType;
import jakarta.persistence.QueryHint;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.time.LocalDateTime;

@Repository
public interface BookRepository extends JpaRepository<Book, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "5000"))
    @Query("SELECT b FROM Book b WHERE b.id = :id")
    Optional<Book> findByIdForUpdate(@Param("id") Long id);

    // Check whether ISBN already exists
    boolean existsByIsbn(String isbn);

    // Check duplicate ISBN when updating a book
    boolean existsByIsbnAndIdNot(String isbn, Long id);

    // Search books by title
    List<Book> findByTitleContainingIgnoreCase(String keyword);

    // Search books by author
    List<Book> findByAuthorContainingIgnoreCase(String author);

    // Find books by category ID
    List<Book> findByCategoryId(Long categoryId);

    // Find book by ISBN
    Optional<Book> findByIsbn(String isbn);

    long count();

    long countByCreatedAtBetween(
        LocalDateTime start,
        LocalDateTime end
    );

    @Query("SELECT COALESCE(SUM(b.totalCopies), 0) FROM Book b")
    long getTotalCopies();

    @Query("SELECT COALESCE(SUM(b.availableCopies), 0) FROM Book b")
    long getAvailableCopies();

}
