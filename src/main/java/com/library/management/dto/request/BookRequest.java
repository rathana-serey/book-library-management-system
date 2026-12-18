package com.library.management.dto.request;

import jakarta.validation.constraints.*;

public class BookRequest {

    @NotBlank(message = "Book title is required")
    @Size(max = 200)
    private String title;

    @NotBlank(message = "ISBN is required")
    @Size(max = 20)
    private String isbn;

    @NotBlank(message = "Author is required")
    @Size(max = 150)
    private String author;

    @Size(max = 150)
    private String publisher;

    private Integer publicationYear;

    @Size(max = 1000)
    private String description;

    @NotNull(message = "Total copies is required")
    @Min(value = 0)
    private Integer totalCopies;

    @Size(max = 500)
    private String coverImageUrl;

    @NotNull(message = "Category is required")
    private Long categoryId;

    // Getters and Setters

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getIsbn() {
        return isbn;
    }

    public void setIsbn(String isbn) {
        this.isbn = isbn;
    }

    public String getAuthor() {
        return author;
    }

    public void setAuthor(String author) {
        this.author = author;
    }

    public String getPublisher() {
        return publisher;
    }

    public void setPublisher(String publisher) {
        this.publisher = publisher;
    }

    public Integer getPublicationYear() {
        return publicationYear;
    }

    public void setPublicationYear(Integer publicationYear) {
        this.publicationYear = publicationYear;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Integer getTotalCopies() {
        return totalCopies;
    }

    public void setTotalCopies(Integer totalCopies) {
        this.totalCopies = totalCopies;
    }

    public String getCoverImageUrl() {
        return coverImageUrl;
    }

    public void setCoverImageUrl(String coverImageUrl) {
        this.coverImageUrl = coverImageUrl;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(Long categoryId) {
        this.categoryId = categoryId;
    }
}