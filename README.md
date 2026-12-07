# FITZONE – Smart Gym Management System

A complete commercial-grade **Gym Management System** built for college DBMS evaluation with **HTML5, CSS3, JavaScript, Bootstrap 5, Chart.js, PHP (PDO), and MySQL**, plus a live interactive Node.js + SQLite preview right inside this workspace.

## XAMPP & phpMyAdmin Installation Guide

1. **Install XAMPP** and start **Apache** and **MySQL** from the XAMPP Control Panel.
2. **Copy Project Folder**: Copy the entire `gym_management/` directory into your XAMPP web root:
   - Windows: `C:\xampp\htdocs\gym_management`
   - macOS: `/Applications/XAMPP/htdocs/gym_management`
   - Linux: `/opt/lampp/htdocs/gym_management`
3. **Import MySQL Database (`gym_management.sql`)**:
   - Open `http://localhost/phpmyadmin` in your browser.
   - Click **Import** → Choose `gym_management/database/gym_management.sql` → Click **Go**.
   - This creates database `gym_management` with all **12 normalized tables**, **6 triggers**, **5 views**, **4 stored procedures**, and sample data.
4. **Launch Website**:
   - Open `http://localhost/gym_management/` to view the **FITZONE Landing Page**.
   - Click **Admin Login** (`http://localhost/gym_management/login.php`) and sign in with:
     - **Username**: `admin`
     - **Password**: `admin123` (hashed with bcrypt in `Admins` table; change in production).

## Demonstrating DBMS Concepts to Your College Evaluator

Open `gym_management/database/gym_management.sql` alongside the live **Reports & DBMS** page (`reports/index.php` or the **Reports & DBMS** tab in the live preview):

- **Normalization & Constraints**: 12 tables with `PRIMARY KEY`, `FOREIGN KEY` (`ON DELETE CASCADE / RESTRICT / SET NULL`), `UNIQUE`, `NOT NULL`, `CHECK`, and `DEFAULT`.
- **SQL Triggers**:
  - `trg_before_attendance_insert`: Blocks duplicate daily attendance AND blocks check-ins when a member's plan is expired.
  - `trg_before_payment_insert`: Rejects non-positive payment amounts (`<= 0`).
  - `trg_after_payment_insert`: Automatically activates membership, writes to `Audit_Logs`, and inserts a `Notifications` receipt.
  - `trg_after_member_update` & `trg_after_member_delete`: Records status changes and deletions in `Audit_Logs`.
- **SQL Views**: `vw_active_members`, `vw_expired_members`, `vw_member_payment_history`, `vw_trainer_member_details`, `vw_monthly_revenue`.
- **Stored Procedures & Transactions**: `sp_register_member`, `sp_renew_membership` (using `START TRANSACTION`, `COMMIT`, `ROLLBACK`), `sp_get_member_details`, `sp_generate_payment_report`.
- **Joins, Aggregates & Nested Queries**: `INNER JOIN`, `LEFT JOIN`, `RIGHT JOIN`, `COUNT()`, `SUM()`, `AVG()`, `MAX()`, `MIN()`, and nested subqueries for above-average payers, zero-attendance members, and highest-attendance members.
