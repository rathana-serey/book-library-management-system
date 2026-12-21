package com.library.management.controller;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@Controller
public class MemberViewController {

    @GetMapping("/members")
    public String membersPage(Model model) {
        model.addAttribute("activePage", "members");
        return "members";
    }

    @GetMapping("/members/new")
    public String addMemberPage(Model model) {
        model.addAttribute("activePage", "members");
        model.addAttribute("memberId", null);
        return "member-form";
    }

    @GetMapping("/members/{id}")
    public String memberDetailPage(@PathVariable Long id, Model model) {
        model.addAttribute("activePage", "members");
        model.addAttribute("memberId", id);
        return "member-detail";
    }

    @GetMapping("/members/{id}/edit")
    public String editMemberPage(@PathVariable Long id, Model model) {
        model.addAttribute("activePage", "members");
        model.addAttribute("memberId", id);
        return "member-form";
    }

    @GetMapping("/profile")
    public String profilePage(Model model) {
        model.addAttribute("activePage", "profile");
        return "profile";
    }
}