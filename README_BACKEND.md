# DineFlow PS002 - Node.js Backend and Eureka Discovery

This backend is designed for the existing DineFlow HTML/CSS/JS frontend.
It uses:

- Node.js
- Express
- MySQL Server
- MySQL Workbench for database setup/inspection
- JWT authentication
- bcrypt password hashing
- REST APIs
- Service registration with the separate Spring Cloud Eureka Server

The API and three domain services use Node.js/Express; the registry uses Spring Boot.

Important: MySQL Workbench manages the database; the frontend calls the Node.js/Express API gateway.

## Project structure

DineFlow_PS002_Backend/
├── backend/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── gateway.js
│       ├── service-app.js
│       ├── auth.js
│       ├── db.js
│       ├── eureka.js
│       ├── seed.js
│       ├── routes/
│       │   ├── auth.js
│       │   ├── menu.js
│       │   └── orders.js
│       └── services/
│           ├── auth-service.js
│           ├── menu-service.js
│           └── order-service.js
├── mysql/
│   ├── 01_create_database.sql
│   ├── 02_seed.sql
│   └── 03_fix_demo_passwords.sql
├── eureka-server/
│   ├── pom.xml
│   └── src/
└── frontend-integration/
    ├── FRONTEND_CHANGES.md
    └── js/
        ├── api.js
        ├── auth.js
        └── orders.js

## Step 1: MySQL Workbench

1. Open MySQL Workbench.
2. Connect to Local instance MySQL80.
3. Open mysql/01_create_database.sql.
4. Execute the entire script at once.
5. Run:

USE dineflow_db;
SHOW TABLES;

Expected tables:
users
menu_items
orders
order_items

6. Run mysql/02_seed.sql to insert the menu data.

Do not execute CHARACTER SET or COLLATE as separate statements. They are clauses of CREATE DATABASE.

## Step 2: Node.js

Install Node.js LTS.

Check:

node -v
npm -v

## Step 3: Configure backend

Open backend in VS Code.

Copy .env.example to .env.

Set your actual MySQL password:

DB_PASSWORD=YOUR_MYSQL_PASSWORD

Keep:

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_NAME=dineflow_db
PORT=8080
AUTH_PORT=8081
MENU_PORT=8082
ORDER_PORT=8083

## Step 4: Install packages

Open VS Code terminal in the backend folder:

npm install

## Step 5: Seed demo users

Run:

npm run seed

Demo accounts:

customer@dineflow.com / Customer@123
staff@dineflow.com / Staff@123
kitchen@dineflow.com / Kitchen@123
admin@dineflow.com / Admin@123

## Step 6: Start backend services

Start Eureka first, then run in `backend`:

```powershell
npm start
```

The API gateway listens on port 8080. Auth, menu, and order services listen on
8081, 8082, and 8083, and register individually in Eureka.

Run any backend service independently with `npm run start:auth`,
`npm run start:menu`, or `npm run start:orders`. Use `npm run start:gateway`
to start only the gateway.

## Eureka Server

From the project root, start the registry in a separate terminal:

```powershell
cd eureka-server
mvn spring-boot:run
```

Dashboard: <http://localhost:8761/>  
Registry API: <http://localhost:8761/eureka/>.
Registered applications: `DINEFLOW-API-GATEWAY`, `DINEFLOW-AUTH-SERVICE`,
`DINEFLOW-MENU-SERVICE`, and `DINEFLOW-ORDER-SERVICE`.

## Step 7: Test backend before opening frontend

Open:
http://localhost:8080/api/health

The gateway health response includes health status for all three backend services.

Then:
http://localhost:8080/api/menu

You should see menu JSON.

## Step 8: Connect frontend

Replace only:
frontend/js/api.js
frontend/js/auth.js
frontend/js/orders.js

with the files in frontend-integration/js/.

Your existing HTML pages already reference these scripts.

## Step 9: Run frontend

Use VS Code Live Server on the existing frontend folder.
Typical URL:
http://127.0.0.1:5500/index.html

## Complete test

1. Open Home.
2. Menu should load from MySQL through the Node API.
3. Add an item to cart.
4. Open Checkout.
5. Select Dine-In, Takeaway, or Delivery.
6. Enter required details.
7. Place Order.
8. Backend validates availability and calculates totals.
9. Order is inserted into orders and order_items.
10. Track Order loads the order from MySQL.
11. Login with a demo account to test JWT.

## Staff/Kitchen order status API

After logging in as staff/kitchen/admin, use:

PATCH http://localhost:8080/api/orders/ORDER_NUMBER/status
Content-Type: application/json
Authorization: Bearer YOUR_TOKEN

Body:
{"status":"PREPARING"}

Valid statuses:
PLACED
CONFIRMED
PREPARING
READY
COMPLETED
CANCELLED

## Menu availability

PATCH /api/menu/1/availability
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{"available":false}

A sold-out item cannot be placed in a new order because the backend checks availability inside the database transaction.
