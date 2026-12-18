package com.library.management.controller;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
@RequestMapping("/members")
public class MemberViewController {

    @GetMapping
    public String membersPage(Model model) {
        model.addAttribute("activePage", "members");
        return "members";
    }

    @GetMapping("/new")
    public String addMemberPage(Model model) {
        model.addAttribute("activePage", "members");
        model.addAttribute("memberId", null);
        return "member-form";
    }

    @GetMapping("/{id}")
    public String memberDetailPage(@PathVariable Long id, Model model) {
        model.addAttribute("activePage", "members");
        model.addAttribute("memberId", id);
        return "member-detail";
    }

    @GetMapping("/{id}/edit")
    public String editMemberPage(@PathVariable Long id, Model model) {
        model.addAttribute("activePage", "members");
        model.addAttribute("memberId", id);
        return "member-form";
    }
}