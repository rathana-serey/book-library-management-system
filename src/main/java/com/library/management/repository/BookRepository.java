
package com.library.management.repository;

import com.library.management.entity.Book;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BookRepository extends JpaRepository<Book, Long> {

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

}
