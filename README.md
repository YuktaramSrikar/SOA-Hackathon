> **Fast setup:** see [QUICK_START.md](QUICK_START.md). Editable Postman requests are in `postman/DineFlow.postman_collection.json`.

# DineFlow PS002 — Ready-to-run version (4 Eureka microservices)

This package keeps the existing frontend UI and changes the backend startup so the Eureka dashboard lists **only these four business microservices**:

1. `DINEFLOW-MENU-SERVICE` — port 8082
2. `DINEFLOW-STAFF-SERVICE` — port 8084
3. `DINEFLOW-KITCHEN-SERVICE` — port 8085
4. `DINEFLOW-ADMIN-SERVICE` — port 8086

The API Gateway runs on port 8080 but does **not** register with Eureka. Authentication routes are hosted by Admin Service, so there is no separate Auth Service entry. This is intentional to keep the dashboard to exactly four entries.

## Requirements
- Node.js 18 or newer
- MySQL Server + MySQL Workbench
- Java 17 and Maven (to run Eureka)
- Existing `dineflow_db` schema (SQL scripts are in `mysql/`)

## Setup once
1. Extract the ZIP.
2. Open `DineFlow_Complete_PS002` in VS Code.
3. In MySQL Workbench, run `mysql/01_create_database.sql` and then `mysql/02_seed.sql` if the database/tables or menu seed data are not present.
4. Copy `backend/.env.example` to `backend/.env`.
5. In `backend/.env`, set `DB_PASSWORD` to your local MySQL password. Keep `DB_NAME=dineflow_db` and `EUREKA_URL=http://localhost:8761/eureka/`.
6. Open a terminal in `backend` and run `npm install`.
7. If demo users need to be reset, run `npm run seed` from `backend` after the `.env` is configured.

## Start the project (4 terminals)

### Terminal 1 — Eureka
```powershell
cd eureka-server
mvn spring-boot:run
```
Wait for Eureka to start, then open <http://localhost:8761/>.

### Terminal 2 — all four microservices + gateway
```powershell
cd backend
npm start
```
This starts Menu, Staff, Kitchen, Admin, and the API Gateway together. The gateway is not registered with Eureka. Wait about 10–20 seconds for service registrations.

### Terminal 3 — frontend
```powershell
cd frontend
python -m http.server 5500
```
Open <http://localhost:5500/login.html>.

## Demo login
- Customer: `customer@dineflow.com` / `Customer@123`
- Staff: `staff@dineflow.com` / `Staff@123`
- Kitchen: `kitchen@dineflow.com` / `Kitchen@123`
- Admin: `admin@dineflow.com` / `Admin@123`

## Verify
- Eureka dashboard: <http://localhost:8761/> — expect only the four `DINEFLOW-...-SERVICE` entries listed above.
- Gateway health: <http://localhost:8080/api/health>
- Menu service health: <http://localhost:8082/api/health>
- Staff service health: <http://localhost:8084/api/health>
- Kitchen service health: <http://localhost:8085/api/health>
- Admin service health: <http://localhost:8086/api/health>

If Eureka shows old entries from a previous run, stop the old Node.js service terminals and restart Eureka; old leases may remain visible briefly until they expire. Do not run old `auth-service.js`, `order-service.js`, or old gateway processes alongside this version.

## Notes
- Do not put a real production secret in a shared ZIP. The `.env` file is ignored by Git and is not included in this package.
- Frontend files are retained from the original project to preserve the same UI.
