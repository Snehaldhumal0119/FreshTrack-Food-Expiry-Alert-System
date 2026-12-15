
-- =========================================
-- FOOD EXPIRY ALERT SYSTEM
-- DATABASE CREATION SCRIPT
-- =========================================

-- 1. Create database
CREATE DATABASE IF NOT EXISTS food_expiry_db;

-- 2. Select database
USE food_expiry_db;

-- 3. Create food products table
CREATE TABLE IF NOT EXISTS food_products (

    product_id INT AUTO_INCREMENT PRIMARY KEY,

    product_name VARCHAR(100) NOT NULL,

    category VARCHAR(50),

    quantity INT NOT NULL,

    purchase_date DATE,

    expiry_date DATE NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

);

-- 4. Insert sample food products
-- Run this INSERT section only once.

INSERT INTO food_products
(product_name, category, quantity, purchase_date, expiry_date)
VALUES
('Milk', 'Dairy', 2, '2026-12-14', '2026-12-17'),
('Rice', 'Grains', 5, '2026-12-10', '2027-06-15'),
('Bread', 'Bakery', 3, '2026-12-09', '2026-12-10'),
('Juice', 'Beverages', 4, '2026-12-13', '2026-12-16');

-- 5. Display all products
SELECT * FROM food_products;

-- 6. Display table structure
DESCRIBE food_products;
