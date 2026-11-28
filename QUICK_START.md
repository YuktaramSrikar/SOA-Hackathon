# DineFlow Quick Start (Windows)

Project: **Multi-Channel Restaurant Management & Kitchen Execution System**

## Requirements
- Node.js 18+ (includes npm)
- MySQL Server running locally (port 3306)
- Java 17 and Maven
- Postman (optional, for API testing/editing)

## One-time setup
1. Open MySQL Workbench and connect to your local MySQL server.
2. Run `mysql/01_create_database.sql` in its entirety.
3. Run `mysql/02_seed.sql` to add sample menu data.
4. Copy `backend/.env.example` to `backend/.env`. Set `DB_PASSWORD` to your own MySQL root password. Do not include angle brackets.
5. Open a terminal in `backend` and run `npm.cmd install`. Then run `npm.cmd run seed` to create demo users.

## Start (use 3 separate terminals)
1. Run `START_EUREKA.bat` or open a terminal in `eureka-server` and run `mvn spring-boot:run`. Wait for the server to start.
2. Run `START_BACKEND.bat` or open a terminal in `backend` and run `npm.cmd start`. This starts the four business services and API gateway.
3. Run `START_FRONTEND.bat` or open a terminal in `frontend` and run `python -m http.server 5500`.

Open: 
- Frontend login: http://localhost:5500/login.html
- Eureka dashboard: http://localhost:8761/
- Gateway health: http://localhost:8080/api/health

## Expected Eureka applications
- `DINEFLOW-MENU-SERVICE` — 8082
- `DINEFLOW-STAFF-SERVICE` — 8084
- `DINEFLOW-KITCHEN-SERVICE` — 8085
- `DINEFLOW-ADMIN-SERVICE` — 8086

The gateway on 8080 is intentionally not registered, so the Eureka dashboard lists only the four requested microservices. The Admin Service also hosts authentication endpoints so a separate Auth Service does not appear.

## Demo accounts
- Customer: `customer@dineflow.com` / `Customer@123`
- Staff: `staff@dineflow.com` / `Staff@123`
- Kitchen: `kitchen@dineflow.com` / `Kitchen@123`
- Admin: `admin@dineflow.com` / `Admin@123`

## Postman (editable APIs)
Import `postman/DineFlow.postman_collection.json` in Postman. Requests include health checks, login, menu CRUD, order creation/lookup, and order-status update. Login as Admin first; the collection stores a returned JWT in `{{token}}`. Replace sample IDs/order numbers as needed.

## If health shows database false
This means MySQL settings or schema are not correct. Confirm MySQL is running, verify `backend/.env` uses the actual password and `DB_NAME=dineflow_db`, and execute `mysql/01_create_database.sql`. Then run `npm.cmd run seed`. Stop and restart the backend after changing `.env`. Do not share your database password.

## Important
The package includes working project source and configuration, but successful local execution depends on your installed Java/Maven/Node.js/MySQL versions and correct local MySQL password. Always check terminal errors if a service fails.
