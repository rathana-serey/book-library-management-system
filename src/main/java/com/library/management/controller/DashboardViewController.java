package com.library.management.controller;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class DashboardViewController {

    @GetMapping("/dashboard")
    public String dashboardPage(Model model) {
        model.addAttribute("activePage", "dashboard");
        return "dashboard";
    }

    @GetMapping("/admin/dashboard")
    public String adminDashboard(Model model) {
        model.addAttribute("activePage", "dashboard");
        model.addAttribute("dashboardRole", "ADMIN");
        return "dashboard";
    }

    @GetMapping("/librarian/dashboard")
    public String librarianDashboard(Model model) {
        model.addAttribute("activePage", "dashboard");
        model.addAttribute("dashboardRole", "LIBRARIAN");
        return "dashboard";
    }

    @GetMapping("/member/dashboard")
    public String memberDashboard(Model model) {
        return "redirect:/borrowings";
    }
}
