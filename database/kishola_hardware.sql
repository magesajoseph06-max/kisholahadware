-- Kishola Hardware database (MySQL 8 / MariaDB 10.4+)
-- Import with phpMyAdmin, or run: npm run setup
CREATE DATABASE IF NOT EXISTS kishola_hardware CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE kishola_hardware;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role ENUM('superadmin','admin','cashier') NOT NULL DEFAULT 'cashier',
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  category VARCHAR(60) NOT NULL,
  unit VARCHAR(20) NOT NULL DEFAULT 'pcs',
  price DECIMAL(14,2) NOT NULL,
  cost_price DECIMAL(14,2) NOT NULL DEFAULT 0,
  stock DECIMAL(12,2) NOT NULL DEFAULT 0,
  reorder_level DECIMAL(12,2) NOT NULL DEFAULT 10,
  is_active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS suppliers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS receipt_counters (
  day DATE PRIMARY KEY,
  last_no INT NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sales (
  id INT AUTO_INCREMENT PRIMARY KEY,
  receipt_no VARCHAR(30) NOT NULL UNIQUE,
  user_id INT NOT NULL,
  total DECIMAL(14,2) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (created_at),
  FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sale_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sale_id INT NOT NULL,
  product_id INT NOT NULL,
  product_name VARCHAR(120) NOT NULL,
  unit VARCHAR(20) NOT NULL,
  quantity DECIMAL(12,2) NOT NULL,
  price DECIMAL(14,2) NOT NULL,
  cost_price DECIMAL(14,2) NOT NULL,
  total DECIMAL(14,2) NOT NULL,
  FOREIGN KEY (sale_id) REFERENCES sales(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS purchases (
  id INT AUTO_INCREMENT PRIMARY KEY,
  supplier_id INT NOT NULL,
  product_id INT NOT NULL,
  user_id INT NOT NULL,
  quantity DECIMAL(12,2) NOT NULL,
  buying_price DECIMAL(14,2) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type VARCHAR(60) NOT NULL,
  amount DECIMAL(14,2) NOT NULL,
  description VARCHAR(255) NOT NULL DEFAULT '',
  user_id INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (created_at),
  FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS settings (
  id TINYINT PRIMARY KEY,
  shop_name VARCHAR(100) NOT NULL,
  tagline VARCHAR(150) NOT NULL DEFAULT '',
  phone VARCHAR(30) NOT NULL DEFAULT '',
  address VARCHAR(255) NOT NULL DEFAULT ''
) ENGINE=InnoDB;

-- Starter data (INSERT IGNORE: running again does not overwrite your records)
INSERT IGNORE INTO settings VALUES (1,'Kishola Hardware','Build Better, Live Better','+255 712 345 678','Dodoma, Tanzania');

-- Passwords: superadmin / Admin@123, admin / Admin@123, cashier / Cashier@123  (CHANGE THEM)
INSERT IGNORE INTO users (id,name,username,email,password_hash,role) VALUES
(1,'Magesa','superadmin','superadmin@kishola.local','$2a$10$ScXR8w9rSVU.dHCxwKfCNeiI.YTg92ZDqEGq1bXean0chwstYymxG','superadmin'),
(2,'John Doe','admin','admin@kishola.local','$2a$10$ScXR8w9rSVU.dHCxwKfCNeiI.YTg92ZDqEGq1bXean0chwstYymxG','admin'),
(3,'Maria Joseph','cashier','cashier@kishola.local','$2a$10$WzV1C/BXVg.N/TNmwg5cDO7L7AEv5XnMJC5LtmojGYRO8EBh.y9ZS','cashier');

INSERT IGNORE INTO products (id,name,category,unit,price,cost_price,stock,reorder_level) VALUES
(1,'Cement','Building','bags',18000,15000,50,10),
(2,'Misumari','Building','kg',4000,3000,100,10),
(3,'Mabati','Roofing','pcs',25000,21000,80,15),
(4,'Pipes','Plumbing','pcs',15000,12000,60,10),
(5,'Paint','Paint','tins',45000,37000,40,8);

INSERT IGNORE INTO suppliers (id,name) VALUES (1,'Tanzania Supplies');
