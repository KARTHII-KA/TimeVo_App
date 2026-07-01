package com.timevo.store.config;

import com.timevo.store.model.Product;
import com.timevo.store.model.User;
import com.timevo.store.repository.ProductRepository;
import com.timevo.store.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Arrays;

@Component
public class DatabaseSeeder implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        // 1. Seed Users
        if (userRepository.count() == 0) {
            User admin = new User(
                    "admin",
                    passwordEncoder.encode("admin123"),
                    "admin@timevo.com",
                    "ROLE_ADMIN"
            );
            User user = new User(
                    "user",
                    passwordEncoder.encode("user123"),
                    "user@timevo.com",
                    "ROLE_USER"
            );
            userRepository.saveAll(Arrays.asList(admin, user));
            System.out.println("DatabaseSeeder: Default accounts created (admin/admin123, user/user123)");
        }

        // 2. Seed Products
        if (productRepository.count() == 0) {
            Product rolex = new Product(
                    "Submariner Date",
                    "The benchmark for divers watches, featuring a signature black dial, unidirectional rotatable bezel, and solid link Oyster bracelet.",
                    BigDecimal.valueOf(12500.00),
                    5,
                    "Diver",
                    "Rolex",
                    "/uploads/rolex_submariner.jpg"
            );
            Product omega = new Product(
                    "Speedmaster Moonwatch",
                    "The legendary Speedmaster is one of Omegas most iconic timepieces, having participated in all six lunar missions.",
                    BigDecimal.valueOf(7600.00),
                    8,
                    "Chronograph",
                    "Omega",
                    "/uploads/omega_speedmaster.jpg"
            );
            Product ap = new Product(
                    "Royal Oak Automatic",
                    "The revolutionary luxury sports timepiece featuring the famous octagonal bezel, hexagonal screws, and Grand Tapisserie dial.",
                    BigDecimal.valueOf(38900.00),
                    3,
                    "Luxury Sport",
                    "Audemars Piguet",
                    "/uploads/ap_royal_oak.jpg"
            );
            Product patek = new Product(
                    "Nautilus 5711",
                    "The epitome of elegant sports watches since 1976, boasting a rounded octagonal bezel and horizontally embossed blue-grey dial.",
                    BigDecimal.valueOf(85000.00),
                    2,
                    "Luxury Sport",
                    "Patek Philippe",
                    "/uploads/patek_nautilus.jpg"
            );
            Product cartier = new Product(
                    "Santos de Cartier",
                    "Created in 1904 for aviator Alberto Santos-Dumont, featuring a square dial with rounded corners and exposed screws.",
                    BigDecimal.valueOf(7750.00),
                    10,
                    "Dress",
                    "Cartier",
                    "/uploads/cartier_santos.jpg"
            );
            Product tag = new Product(
                    "Monaco Chronograph",
                    "The iconic square-cased automatic chronograph made famous by Steve McQueen, boasting a striking blue dial and race-inspired design.",
                    BigDecimal.valueOf(6800.00),
                    6,
                    "Chronograph",
                    "Tag Heuer",
                    "/uploads/tag_monaco.jpg"
            );
            Product tissot = new Product(
                    "PRX Powermatic 80",
                    "A thin, smooth design with an integrated bracelet, waffle-pattern dial, and the revolutionary Powermatic 80 automatic movement.",
                    BigDecimal.valueOf(725.00),
                    25,
                    "Everyday",
                    "Tissot",
                    "/uploads/tissot_prx.jpg"
            );

            productRepository.saveAll(Arrays.asList(rolex, omega, ap, patek, cartier, tag, tissot));
            System.out.println("DatabaseSeeder: Default luxury watches catalog seeded");
        }
    }
}
