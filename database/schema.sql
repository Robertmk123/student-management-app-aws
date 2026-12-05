CREATE DATABASE IF NOT EXISTS student_management;
USE student_management;

CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  course VARCHAR(120) NOT NULL,
  enrollment_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO students (first_name, last_name, email, course, enrollment_date)
VALUES
  ('Ava', 'Patel', 'ava.patel@example.com', 'Cloud Computing', '2026-09-01'),
  ('Noah', 'Williams', 'noah.williams@example.com', 'Software Engineering', '2026-09-05'),
  ('Mia', 'Chen', 'mia.chen@example.com', 'Cybersecurity', '2026-09-10')
ON DUPLICATE KEY UPDATE email = VALUES(email);
