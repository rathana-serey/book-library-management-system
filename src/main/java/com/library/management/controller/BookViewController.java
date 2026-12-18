package com.library.management.controller;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
@RequestMapping("/books")
public class BookViewController {

    @GetMapping
    public String booksPage(Model model) {
        model.addAttribute("activePage", "books");
        return "books";
    }

    @GetMapping("/new")
    public String addBookPage(Model model) {
        model.addAttribute("activePage", "books");
        model.addAttribute("bookId", null);
        return "book-form";
    }

    @GetMapping("/{id}")
    public String bookDetailPage(@PathVariable Long id, Model model) {
        model.addAttribute("activePage", "books");
        model.addAttribute("bookId", id);
        return "book-detail";
    }

    @GetMapping("/{id}/edit")
    public String editBookPage(@PathVariable Long id, Model model) {
        model.addAttribute("activePage", "books");
        model.addAttribute("bookId", id);
        return "book-form";
    }
}