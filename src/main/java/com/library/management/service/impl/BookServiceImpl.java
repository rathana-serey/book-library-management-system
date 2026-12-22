package com.library.management.service.impl;

import com.library.management.exception.DuplicateResourceException;
import com.library.management.exception.ResourceNotFoundException;
import com.library.management.dto.request.BookRequest;
import com.library.management.dto.response.BookResponse;
import com.library.management.entity.Book;
import com.library.management.entity.Category;
import com.library.management.repository.BookRepository;
import com.library.management.repository.CategoryRepository;
import com.library.management.service.BookService;
import com.library.management.service.StaffActivityService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.ArrayList;
import java.util.Objects;

@Service
@Transactional
public class BookServiceImpl implements BookService {

    private final BookRepository bookRepository;
    private final CategoryRepository categoryRepository;
    private final StaffActivityService staffActivityService;

    public BookServiceImpl(
            BookRepository bookRepository,
            CategoryRepository categoryRepository,
            StaffActivityService staffActivityService) {
        this.bookRepository = bookRepository;
        this.categoryRepository = categoryRepository;
        this.staffActivityService = staffActivityService;
    }


    @Override
    public BookResponse createBook(BookRequest request) {

        // 1. Check duplicate ISBN
        if (bookRepository.existsByIsbn(request.getIsbn())) {
            throw new DuplicateResourceException("ISBN already exists");
        }

        // 2. Find category
        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));

        // 3. Create Book entity
        Book book = new Book();

        book.setTitle(request.getTitle());
        book.setIsbn(request.getIsbn());
        book.setAuthor(request.getAuthor());
        book.setPublisher(request.getPublisher());
        book.setPublicationYear(request.getPublicationYear());
        book.setDescription(request.getDescription());
        book.setTotalCopies(request.getTotalCopies());

        // Initially available copies = total copies
        book.setAvailableCopies(request.getTotalCopies());

        book.setCoverImageUrl(request.getCoverImageUrl());
        book.setCategory(category);

        // 4. Set timestamps
        book.setCreatedAt(LocalDateTime.now());
        book.setUpdatedAt(LocalDateTime.now());

        // 5. Save book
        Book savedBook = bookRepository.save(book);
        staffActivityService.record(
                "BOOK_CREATED",
                "BOOK",
                savedBook.getId(),
                "Created book \"" + savedBook.getTitle() + "\" (ISBN " + savedBook.getIsbn() + ")."
        );

        // 6. Convert Entity to Response DTO
        return mapToResponse(savedBook);
    }

    private BookResponse mapToResponse(Book book) {

        BookResponse response = new BookResponse();

        response.setId(book.getId());
        response.setTitle(book.getTitle());
        response.setIsbn(book.getIsbn());
        response.setAuthor(book.getAuthor());
        response.setPublisher(book.getPublisher());
        response.setPublicationYear(book.getPublicationYear());
        response.setDescription(book.getDescription());
        response.setTotalCopies(book.getTotalCopies());
        response.setAvailableCopies(book.getAvailableCopies());
        response.setCoverImageUrl(book.getCoverImageUrl());

        response.setCategoryId(book.getCategory().getId());
        response.setCategoryName(book.getCategory().getName());

        response.setCreatedAt(book.getCreatedAt());
        response.setUpdatedAt(book.getUpdatedAt());

        return response;
    }

    @Override
    public List<BookResponse> getBooksByCategory(Long categoryId) {

        List<Book> books = bookRepository.findByCategoryId(categoryId);

        return books.stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    public List<BookResponse> getAllBooks() {

        List<Book> books = bookRepository.findAll();

        return books.stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    public BookResponse getBookById(Long id) {
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Book not found with ID: " + id));

        return mapToResponse(book);
    }

    @Override
    public BookResponse updateBook(Long id, BookRequest request) {

        // 1. Find existing book
        // 1. Find existing book
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Book not found with ID: " + id));

        // 2. Check duplicate ISBN
        if (bookRepository.existsByIsbnAndIdNot(request.getIsbn(), id)) {
            throw new DuplicateResourceException("ISBN already exists");
        }

        // 3. Find category
        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));

        List<String> changedFields = new ArrayList<>();
        if (!Objects.equals(book.getTitle(), request.getTitle())) changedFields.add("title");
        if (!Objects.equals(book.getIsbn(), request.getIsbn())) changedFields.add("ISBN");
        if (!Objects.equals(book.getAuthor(), request.getAuthor())) changedFields.add("author");
        if (!Objects.equals(book.getPublisher(), request.getPublisher())) changedFields.add("publisher");
        if (!Objects.equals(book.getPublicationYear(), request.getPublicationYear())) changedFields.add("publication year");
        if (!Objects.equals(book.getDescription(), request.getDescription())) changedFields.add("description");
        if (!Objects.equals(book.getTotalCopies(), request.getTotalCopies())) changedFields.add("total copies");
        if (!Objects.equals(book.getCoverImageUrl(), request.getCoverImageUrl())) changedFields.add("cover image");
        if (!Objects.equals(book.getCategory().getId(), category.getId())) changedFields.add("category");

        // 4. Calculate borrowed copies
        int borrowedCopies = book.getTotalCopies() - book.getAvailableCopies();

        // 5. Validate new total copies
        if (request.getTotalCopies() < borrowedCopies) {
            throw new IllegalArgumentException("Total copies cannot be less than borrowed copies");
        }

        // 6. Update book information
        book.setTitle(request.getTitle());
        book.setIsbn(request.getIsbn());
        book.setAuthor(request.getAuthor());
        book.setPublisher(request.getPublisher());
        book.setPublicationYear(request.getPublicationYear());
        book.setDescription(request.getDescription());
        book.setTotalCopies(request.getTotalCopies());

        // Preserve borrowed copies
        book.setAvailableCopies(request.getTotalCopies() - borrowedCopies);

        book.setCoverImageUrl(request.getCoverImageUrl());
        book.setCategory(category);

        // 7. Update timestamp
        book.setUpdatedAt(LocalDateTime.now());

        // 8. Save updated book
        Book updatedBook = bookRepository.save(book);

        if (!changedFields.isEmpty()) {
            staffActivityService.record(
                    "BOOK_UPDATED",
                    "BOOK",
                    updatedBook.getId(),
                    "Updated book “" + updatedBook.getTitle()
                            + "”; changed fields: " + String.join(", ", changedFields) + "."
            );
        }

        return mapToResponse(updatedBook);
    }

    @Override
    public void deleteBook(Long id) {

        // 1. Check whether book exists
        // 1. Find existing book
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Book not found with ID: " + id));
        // 2. Delete book
        bookRepository.delete(book);
        staffActivityService.record(
                "BOOK_DELETED",
                "BOOK",
                book.getId(),
                "Deleted book “" + book.getTitle() + "” (ISBN " + book.getIsbn() + ")."
        );
    }

    @Override
    public List<BookResponse> searchBooks(String keyword) {

        // 1. Search by title
        List<Book> titleResults =
                bookRepository.findByTitleContainingIgnoreCase(keyword);

        // 2. Search by author
        List<Book> authorResults =
                bookRepository.findByAuthorContainingIgnoreCase(keyword);

        // 3. Combine results and remove duplicates
        java.util.Map<Long, Book> results = new java.util.LinkedHashMap<>();

        titleResults.forEach(book -> results.put(book.getId(), book));
        authorResults.forEach(book -> results.put(book.getId(), book));

        // 4. Convert to Response DTO
        return results.values().stream()
                .map(this::mapToResponse)
                .toList();
    }
}
