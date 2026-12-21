package com.library.management;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;



@EnableScheduling
@SpringBootApplication
public class BookLibraryManagementSystemApplication {

	public static void main(String[] args) {
		SpringApplication.run(BookLibraryManagementSystemApplication.class, args);
	}

}
