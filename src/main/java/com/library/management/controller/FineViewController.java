package com.library.management.controller;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
@RequestMapping("/fines")
public class FineViewController {

    @GetMapping
    public String finesPage(Model model) {
        model.addAttribute("activePage", "fines");
        return "fines";
    }

    @GetMapping("/{id}")
    public String fineDetailPage(@PathVariable Long id, Model model) {
        model.addAttribute("activePage", "fines");
        model.addAttribute("fineId", id);
        return "fine-detail";
    }
}
