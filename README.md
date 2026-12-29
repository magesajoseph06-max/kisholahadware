# Kishola Hardware - Shop Management System
Node.js + Express.js + MySQL + HTML/CSS/JavaScript

## Requirements
- Node.js 18 or newer
- MySQL 8 or MariaDB 10.4+ (XAMPP works: start **MySQL** in the control panel)
- Internet once, for `npm install`

## Run it
Open a terminal inside the `kishola-hardware` folder.

1. `npm install`
2. Copy `.env.example` to `.env` (Windows: `copy .env.example .env`, Linux/Mac: `cp .env.example .env`).
   Set your MySQL password (XAMPP default is empty) and change `SESSION_SECRET`.
3. `npm run setup` (or import `database/kishola_hardware.sql` in phpMyAdmin)
4. `npm start`
5. Open http://localhost:3000

## Starter accounts (change the passwords after the first login)
| Username | Password | Role |
|---|---|---|
| superadmin | Admin@123 | Super Admin |
| admin | Admin@123 | Admin |
| cashier | Cashier@123 | Cashier |

## Who can do what
| Page | Super Admin | Admin | Cashier |
|---|---|---|---|
| Dashboard | Yes | Yes | Own sales, stock alerts |
| Products | Edit | Edit | View |
| Sales and receipt | Yes | Yes | Yes (own receipts) |
| Purchases, Expenses, Reports | Yes | Yes | No |
| Users | All accounts | Not Super Admin accounts | No |
| Shop info | Yes | Yes | No |
| Database backup | Yes | No | No |
| Change own password | Yes | Yes | Yes |

## Folders
    server.js      app start
    db.js          MySQL connection
    database/      SQL file (tables + starter data)
    routes/        API for each page
    middleware/    login and role checks
    public/        HTML, CSS, browser JavaScript
    scripts/       database setup

## Good to know
- **Profit** = Sales - buying cost of the goods sold - Expenses.
- A purchase adds stock and updates the buying price (weighted average).
- WhatsApp and SMS open the app with the receipt typed; you press Send. SMS needs a phone.
- "Delete" hides a product or deactivates a user, so old records stay correct.
- A completed sale cannot be cancelled from the screens.
- Restore a backup: import the downloaded `.sql` file into the `kishola_hardware` database
  (phpMyAdmin > Import). It **replaces** the current data.
- To use it online: use HTTPS, set `COOKIE_SECURE=true`, use a MySQL user with a password,
  and change all starter passwords.
