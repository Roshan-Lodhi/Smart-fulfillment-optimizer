# SFO Backend (Phase 4 — Spring Boot 3 + MongoDB + JWT Auth)

Java 21 + Spring Boot 3 backend for **Smart Fulfillment Optimizer (SFO)** following Clean Architecture (`controller`, `service`, `repository`, `model`, `dto`, `security`, `exception`, `config`).

## Prerequisites
- **Java 21 LTS** (`java -version`)
- **MongoDB** running locally (`mongodb://localhost:27017/sfo_db`) or a MongoDB Atlas connection URI

## Environment Variables
| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `8080` | HTTP server port |
| `MONGODB_URI` | `mongodb://localhost:27017/sfo_db` | MongoDB connection string |
| `JWT_SECRET` | Dev fallback 256-bit key | Secret key (>= 32 chars) for HS256 JWT signing |
| `JWT_ACCESS_EXPIRATION_MS` | `86400000` (24h) | Access token TTL in ms |
| `JWT_REFRESH_EXPIRATION_MS` | `604800000` (7d) | Refresh token TTL in ms |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:5175,https://smart-fulfillment-optimizer.vercel.app` | Comma-separated CORS allowed origin patterns |

## Compile, Test & Run Commands (from `/backend`)

Set `JAVA_HOME` to JDK 21 if needed, then compile and run unit tests:
```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21"
.\mvnw.cmd clean test
```

Compile cleanly without running tests:
```powershell
.\mvnw.cmd clean compile
```

Run the Spring Boot server locally:
```powershell
.\mvnw.cmd spring-boot:run
```

## Swagger / OpenAPI
- **Swagger UI:** http://localhost:8080/swagger-ui.html
- **OpenAPI JSON:** http://localhost:8080/v3/api-docs

## Seeded Data (Idempotent Startup Seeders)
1. **`UserDataSeeder` (`@Order(1)`)** seeds 4 demo accounts if absent (password: `Password@123`):
   - `admin@sfo.com` (`SUPER_ADMIN`)
   - `manager@sfo.com` (`WAREHOUSE_MANAGER`)
   - `driver@sfo.com` (`DRIVER`)
   - `customer@sfo.com` (`CUSTOMER`)
2. **`LogisticsDataSeeder` (`@Order(2)`)** seeds if collections are empty:
   - **3 Regional Warehouses** (`Mumbai Port Hub`, `Pune West Hub`, `Bangalore Central Hub`) with `2dsphere` GeoJSON coordinates
   - **4 Fleet Vehicles** (`MH-04-AB-1234`, `MH-04-CD-5678`, `MH-12-EF-9012`, `KA-01-GH-3456`)
   - **10 Realistic Orders** (`SFO-TRK-1001` through `SFO-TRK-1010`) spanning `PENDING`, `OUT_FOR_DELIVERY`, and `DELIVERED`

## Complete REST API Endpoints

### Authentication (`/api/auth`) — Public except `/me`
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `POST` | `/api/auth/register` | Public | Register a new user, hash password (BCrypt), return JWT access & refresh tokens |
| `POST` | `/api/auth/login` | Public | Validate credentials, return access/refresh tokens + user profile |
| `POST` | `/api/auth/refresh` | Public | Exchange valid refresh token for new access/refresh tokens |
| `GET` | `/api/auth/me` | Authenticated | Return current authenticated user profile |

### Orders (`/api/orders`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/api/orders?status=&search=` | Authenticated | Managers/Admins see all; Drivers see assigned orders; Customers see orders matching their email |
| `GET` | `/api/orders/{id}` | Authenticated | Get single order (role/ownership checked) |
| `GET` | `/api/orders/track/{trackingCode}` | Authenticated | Track order by tracking code (role/ownership checked) |
| `POST` | `/api/orders` | `WAREHOUSE_MANAGER`, `SUPER_ADMIN` | Create a single order with GeoJSON coordinates and OTP |
| `POST` | `/api/orders/bulk` | `WAREHOUSE_MANAGER`, `SUPER_ADMIN` | Bulk import a JSON array of orders |
| `PUT` | `/api/orders/{id}` | `WAREHOUSE_MANAGER`, `SUPER_ADMIN` | Update order details |
| `PATCH` | `/api/orders/{id}/status` | `WAREHOUSE_MANAGER`, `SUPER_ADMIN`, `DRIVER` | Update status; Drivers must supply matching customer `otp` to set `DELIVERED` |
| `DELETE` | `/api/orders/{id}` | `WAREHOUSE_MANAGER`, `SUPER_ADMIN` | Delete an order |

### Vehicles (`/api/vehicles`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/api/vehicles?status=&warehouseId=` | `SUPER_ADMIN`, `WAREHOUSE_MANAGER`, `DRIVER` | List fleet vehicles with optional status/warehouse filters |
| `POST` | `/api/vehicles` | `WAREHOUSE_MANAGER`, `SUPER_ADMIN` | Register a new fleet vehicle |
| `PUT` | `/api/vehicles/{id}` | `WAREHOUSE_MANAGER`, `SUPER_ADMIN` | Update vehicle capacity, assignment, or status |
| `DELETE` | `/api/vehicles/{id}` | `WAREHOUSE_MANAGER`, `SUPER_ADMIN` | Delete a vehicle |

### Warehouses (`/api/warehouses`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/api/warehouses?status=` | `SUPER_ADMIN`, `WAREHOUSE_MANAGER` | List regional warehouse hubs |
| `POST` | `/api/warehouses` | `SUPER_ADMIN` | Create a new warehouse hub |
| `PUT` | `/api/warehouses/{id}` | `SUPER_ADMIN` | Update an existing warehouse hub |

### Admin User Management (`/api/admin/users`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/api/admin/users?role=&search=` | `SUPER_ADMIN` | List users with optional role and search filters (`passwordHash` never exposed) |
| `POST` | `/api/admin/users` | `SUPER_ADMIN` | Create a user with role & BCrypt-hashed password |
| `PATCH` | `/api/admin/users/{id}/status` | `SUPER_ADMIN` | Toggle user status (`ACTIVE` / `SUSPENDED`) |

### Optimization Runs (`/api/runs`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `POST` | `/api/runs/optimize` | `WAREHOUSE_MANAGER`, `SUPER_ADMIN` | Run 2D Knapsack + Held-Karp (`n<=15`) / Nearest Neighbor + 2-Opt (`n>15`) DP engine, persist `OptimizationRun`, and optionally commit dispatch |
| `GET` | `/api/runs` | `WAREHOUSE_MANAGER`, `SUPER_ADMIN`, `DRIVER` | List optimization runs (Drivers see only runs assigned to them) |
| `GET` | `/api/runs/{id}` | `WAREHOUSE_MANAGER`, `SUPER_ADMIN`, `DRIVER` | Fetch a single optimization run by ID |

### What-If Simulations (`/api/simulations`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `POST` | `/api/simulations/run` | `WAREHOUSE_MANAGER`, `SUPER_ADMIN` | Compare baseline vs. modified weight/volume/fuel/penalty parameters in memory without mutating DB orders |
| `POST` | `/api/simulations/snapshots` | `WAREHOUSE_MANAGER`, `SUPER_ADMIN` | Save a simulation comparison snapshot |
| `GET` | `/api/simulations/snapshots` | `WAREHOUSE_MANAGER`, `SUPER_ADMIN` | List saved simulation snapshots |
| `DELETE` | `/api/simulations/snapshots/{id}` | `WAREHOUSE_MANAGER`, `SUPER_ADMIN` | Delete a saved simulation snapshot |

### Analytics (`/api/analytics`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/api/analytics/summary` | `WAREHOUSE_MANAGER`, `SUPER_ADMIN` | Aggregate live MongoDB stats (orders by status, fleet utilization, optimization profit, penalties saved, avg distance/fuel) |
