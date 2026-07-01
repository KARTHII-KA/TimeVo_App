-- Timevo Store Database Schema
-- Use this file to initialize your MySQL database

CREATE DATABASE IF NOT EXISTS timevo_db;
USE timevo_db;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(100) NOT NULL, -- BCrypt Hash
    email VARCHAR(100) UNIQUE NOT NULL,
    role VARCHAR(20) NOT NULL, -- ROLE_USER, ROLE_ADMIN
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Products Table
CREATE TABLE IF NOT EXISTS products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    stock INT NOT NULL,
    category VARCHAR(50) NOT NULL,
    brand VARCHAR(50) NOT NULL,
    image_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Cart Items Table
CREATE TABLE IF NOT EXISTS cart_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    quantity INT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Orders Table
CREATE TABLE IF NOT EXISTS orders (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_number VARCHAR(50) UNIQUE NOT NULL,
    user_id BIGINT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(20) NOT NULL, -- PENDING, SHIPPED, DELIVERED, CANCELLED
    customer_name VARCHAR(100) NOT NULL,
    shipping_address TEXT NOT NULL,
    phone VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Order Items Table
CREATE TABLE IF NOT EXISTS order_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    quantity INT NOT NULL,
    price DECIMAL(10, 2) NOT NULL, -- Historical price at purchase
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Payments Table
CREATE TABLE IF NOT EXISTS payments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT NOT NULL,
    payment_method VARCHAR(50) NOT NULL, -- CREDIT_CARD, PAYPAL, COD, etc.
    payment_status VARCHAR(20) NOT NULL, -- PENDING, COMPLETED, FAILED
    transaction_id VARCHAR(100),
    amount DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- SEED DATA
-- ==========================================

-- Seed Users
-- Passwords are encrypted with BCrypt (strength 10)
-- admin123 -> $2a$10$RzU9mveN82vQ1e.FhGpeue1Wl/2r8rJvS6Z.t9.k/uA144PzE5y4q
-- user123  -> $2a$10$Vp2p68zU6HkGZ7/73L3Z.eQ3l9Uf5.n3j1B8K7v9sA2m4vKq5wEem
INSERT INTO users (username, password, email, role) VALUES
('admin', '$2a$10$RzU9mveN82vQ1e.FhGpeue1Wl/2r8rJvS6Z.t9.k/uA144PzE5y4q', 'admin@timevo.com', 'ROLE_ADMIN'),
('user', '$2a$10$Vp2p68zU6HkGZ7/73L3Z.eQ3l9Uf5.n3j1B8K7v9sA2m4vKq5wEem', 'user@timevo.com', 'ROLE_USER')
ON DUPLICATE KEY UPDATE username=username;

-- Seed Products (Luxury Watches)
INSERT INTO products (name, description, price, stock, category, brand, image_url) VALUES
('Submariner Date', 'The benchmark for divers watches, featuring a signature black dial, unidirectional rotatable bezel, and solid link Oyster bracelet.', 12500.00, 5, 'Diver', 'Rolex', '/uploads/rolex_submariner.jpg'),
('Speedmaster Moonwatch', 'The legendary Speedmaster is one of Omegas most iconic timepieces, having participated in all six lunar missions.', 7600.00, 8, 'Chronograph', 'Omega', '/uploads/omega_speedmaster.jpg'),
('Royal Oak Automatic', 'The revolutionary luxury sports timepiece featuring the famous octagonal bezel, hexagonal screws, and Grand Tapisserie dial.', 38900.00, 3, 'Luxury Sport', 'Audemars Piguet', '/uploads/ap_royal_oak.jpg'),
('Nautilus 5711', 'The epitome of elegant sports watches since 1976, boasting a rounded octagonal bezel and horizontally embossed blue-grey dial.', 85000.00, 2, 'Luxury Sport', 'Patek Philippe', '/uploads/patek_nautilus.jpg'),
('Santos de Cartier', 'Created in 1904 for aviator Alberto Santos-Dumont, featuring a square dial with rounded corners and exposed screws.', 7750.00, 10, 'Dress', 'Cartier', '/uploads/cartier_santos.jpg'),
('Monaco Chronograph', 'The iconic square-cased automatic chronograph made famous by Steve McQueen, boasting a striking blue dial and race-inspired design.', 6800.00, 6, 'Chronograph', 'Tag Heuer', '/uploads/tag_monaco.jpg'),
('PRX Powermatic 80', 'A thin, smooth design with an integrated bracelet, waffle-pattern dial, and the revolutionary Powermatic 80 automatic movement.', 725.00, 25, 'Everyday', 'Tissot', '/uploads/tissot_prx.jpg')
ON DUPLICATE KEY UPDATE name=name;
