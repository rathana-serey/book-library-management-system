package com.library.management.controller;

import org.springframework.stereotype.Controller;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class NotificationViewController {

    @GetMapping("/notifications")
    @PreAuthorize("hasRole('MEMBER')")
    public String notificationsPage(Model model) {
        model.addAttribute("activePage", "notifications");
        return "notifications";
    }
}
