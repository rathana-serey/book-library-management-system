package com.library.management.controller;

import com.library.management.security.CustomUserDetailsService;
import com.library.management.security.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.model;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.view;

@WebMvcTest(HomeController.class)
@AutoConfigureMockMvc(addFilters = false)
class HomeControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void homePageRendersAllRequiredSections() throws Exception {
        mockMvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(view().name("index"))
                .andExpect(model().attribute("activePage", "home"))
                .andExpect(content().string(containsString("Book Library")))
                .andExpect(content().string(containsString("Explore Books")))
                .andExpect(content().string(containsString("Our Features")))
                .andExpect(content().string(containsString("Manage Books")))
                .andExpect(content().string(containsString("Browse Categories")))
                .andExpect(content().string(containsString("Member Management")))
                .andExpect(content().string(containsString("Track Borrowing")))
                .andExpect(content().string(containsString("About the System")))
                .andExpect(content().string(containsString("Spring Boot")));
    }

    @Test
    void homeAliasRendersIndexView() throws Exception {
        mockMvc.perform(get("/home"))
                .andExpect(status().isOk())
                .andExpect(view().name("index"));
    }
}
