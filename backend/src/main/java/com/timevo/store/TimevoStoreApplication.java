package com.timevo.store;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

import java.io.File;

@SpringBootApplication
public class TimevoStoreApplication {

    @Value("${timevo.upload.dir:uploads}")
    private String uploadDir;

    public static void main(String[] args) {
        SpringApplication.run(TimevoStoreApplication.class, args);
    }

    @Bean
    public CommandLineRunner init() {
        return args -> {
            File dir = new File(uploadDir);
            if (!dir.exists()) {
                boolean created = dir.mkdirs();
                if (created) {
                    System.out.println("Uploads directory created successfully: " + dir.getAbsolutePath());
                } else {
                    System.err.println("Failed to create uploads directory at " + dir.getAbsolutePath());
                }
            } else {
                System.out.println("Uploads directory already exists: " + dir.getAbsolutePath());
            }
        };
    }
}
