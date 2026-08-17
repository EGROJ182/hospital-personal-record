CREATE USER 'hospital_app'@'localhost' IDENTIFIED BY '!1q2w3e4r5t6y7u8i9o0p';
GRANT ALL PRIVILEGES ON hospital_control.* TO 'hospital_app'@'localhost';
FLUSH PRIVILEGES;