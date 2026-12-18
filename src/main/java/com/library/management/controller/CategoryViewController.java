package com.library.management.controller;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class CategoryViewController {

    @GetMapping("/categories")
    public String categoriesPage(Model model) {
        model.addAttribute("activePage", "categories");
        return "categories";
    }
}