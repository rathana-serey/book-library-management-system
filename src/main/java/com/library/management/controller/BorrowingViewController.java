package com.library.management.controller;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
@RequestMapping("/borrowings")
public class BorrowingViewController {

    @GetMapping
    public String borrowingsPage(Model model) {
        model.addAttribute("activePage", "borrowings");
        return "borrowings";
    }

    @GetMapping("/new")
    public String createBorrowingPage(Model model) {
        model.addAttribute("activePage", "borrowings");
        return "borrowing-form";
    }

    @GetMapping("/{id}")
    public String borrowingDetailPage(@PathVariable Long id, Model model) {
        model.addAttribute("activePage", "borrowings");
        model.addAttribute("borrowingId", id);
        return "borrowing-detail";
    }
}