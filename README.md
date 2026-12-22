# 🚀 Smart Fulfillment Optimizer (SFO)

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-black?style=flat&logo=vercel)](https://smart-fulfillment-optimizer.vercel.app/)
[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](./LICENSE)
![Java](https://img.shields.io/badge/Java-21-orange.svg)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3-brightgreen.svg)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248.svg)
![React](https://img.shields.io/badge/React-TypeScript%20%2B%20Vite-61DAFB.svg)

Full-stack logistics and route optimization platform combining **2D 0/1 Knapsack DP** with **Held-Karp TSP / Nearest Neighbor + 2-Opt**, role-based JWT portals, OTP delivery verification, and What-If simulations.


🔗 **Live Demo:** [smart-fulfillment-optimizer.vercel.app](https://smart-fulfillment-optimizer.vercel.app/)  
 
---

## Key Features

* **JWT RBAC & 4 Portals:** Role-protected dashboards for `SUPER_ADMIN`, `WAREHOUSE_MANAGER`, `DRIVER`, and `CUSTOMER` with 1-click demo logins.
* **Java DP Optimization Engine:** Selects optimal orders via **2D 0/1 Knapsack** (`value + penalty × multiplier`) and orders routes using **Held-Karp Bitmask DP** (`n ≤ 15` stops) or **Nearest Neighbor + 2-Opt** (`n > 15`).
* **Interactive Planning & Analytics:** Leaflet route maps, dispatch commits to MongoDB, Recharts KPI dashboards, and What-If scenario snapshots.
* **OTP Delivery & Public Tracking:** Server-side OTP verification for drivers and tracking-code lookup for customers.

---

## Tech Stack

* **Backend (`/backend`):** Java 21, Spring Boot 3, Spring Security (JWT), Spring Data MongoDB (`GeoJsonPoint` `2dsphere`), Springdoc OpenAPI, JUnit 5.
* **Frontend (`/frontend`):** React, TypeScript, Vite, Tailwind CSS, Leaflet, Recharts.
* **Database & Hosting:** MongoDB Atlas (or local MongoDB), Vercel (`frontend/vercel.json`).

---

## Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| `SUPER_ADMIN` | `admin@sfo.com` | `Password@123` |
| `WAREHOUSE_MANAGER` | `manager@sfo.com` | `Password@123` |
| `DRIVER` | `driver@sfo.com` | `Password@123` |
| `CUSTOMER` | `customer@sfo.com` | `Password@123` |

---

## Quick Start

### 1. Backend
Env variables: `MONGODB_URI` (include `/sfo` for Atlas), `JWT_SECRET`, `PORT` (`8080`), `CORS_ALLOWED_ORIGINS` (`http://localhost:5173`).

```powershell
# Windows (PowerShell)
cd backend
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21"
$env:MONGODB_URI = "mongodb+srv://<user>:<password>@<cluster>.mongodb.net/sfo?retryWrites=true&w=majority"
.\mvnw.cmd spring-boot:run
```
* **Health:** `http://localhost:8080/api/health` · **Swagger UI:** `http://localhost:8080/swagger-ui.html`

### 2. Frontend
Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_BASE_URL=http://localhost:8080/api`).

```bash
cd frontend
npm install
npm run dev
```

### 3. Tests & Build
```powershell
# Backend unit tests
cd backend
.\mvnw.cmd clean test

# Frontend production build (run from project root)
cd frontend
npm run build
```

---

## Core API Endpoints

* **Auth & Health:** `/api/health`, `/api/auth/{register,login,refresh,me}`
* **Logistics:** `/api/orders`, `/api/orders/bulk`, `/api/orders/{id}/status`, `/api/orders/track/{trackingCode}`, `/api/vehicles`, `/api/warehouses`
* **Optimization & Analytics:** `/api/runs/optimize`, `/api/runs`, `/api/simulations/run`, `/api/simulations/snapshots`, `/api/analytics/summary`
* **Admin:** `/api/admin/users`, `/api/admin/users/{id}/status`

---

## License

Licensed under the [Apache License 2.0](./LICENSE) — Copyright 2026 Roshan Lodhi.
