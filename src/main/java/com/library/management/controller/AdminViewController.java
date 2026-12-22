package com.library.management.controller;

import org.springframework.stereotype.Controller;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class AdminViewController {

    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public String usersPage(Model model) {
        model.addAttribute("activePage", "users");
        return "users";
    }

    @GetMapping("/reports")
    @PreAuthorize("hasAnyRole('ADMIN', 'LIBRARIAN')")
    public String reportsPage(Model model) {
        model.addAttribute("activePage", "reports");
        return "reports";
    }
}
