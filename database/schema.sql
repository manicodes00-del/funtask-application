-- LoveQuest MySQL Database
-- Run in phpMyAdmin or: mysql -u root -p < database/schema.sql

CREATE DATABASE IF NOT EXISTS lovequest_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE lovequest_db;

CREATE TABLE IF NOT EXISTS players (
  id INT AUTO_INCREMENT PRIMARY KEY,
  player_name VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS submissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  player_name VARCHAR(100) NOT NULL,
  mode ENUM('basic', 'advanced') NOT NULL DEFAULT 'basic',
  level_num INT NOT NULL,
  level_title VARCHAR(200) NOT NULL,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_player_mode (player_name, mode)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS answers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  submission_id INT NOT NULL,
  question_index INT NOT NULL,
  question_text TEXT NOT NULL,
  answer_type ENUM('text', 'photo', 'video', 'file') NOT NULL,
  answer_text TEXT NULL,
  file_path VARCHAR(500) NULL,
  file_name VARCHAR(255) NULL,
  FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS player_progress (
  id INT AUTO_INCREMENT PRIMARY KEY,
  player_name VARCHAR(100) NOT NULL,
  mode ENUM('basic', 'advanced') NOT NULL,
  current_level INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_player_mode (player_name, mode)
) ENGINE=InnoDB;
