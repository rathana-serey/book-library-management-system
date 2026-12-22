package com.library.management.controller;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class StaffActivityPageController {

    @GetMapping("/staff-activity")
    public String staffActivityPage(Model model) {
        model.addAttribute("activePage", "staff-activity");
        return "staff-activity";
    }
}
