# 🚀 Smart Fulfillment Optimizer (SFO)

Enterprise Logistics Platform with Route Optimization

---

## Architecture

```
sfo/
├── backend/          # Java 21 + Spring Boot 3 + MongoDB
│   └── src/main/java/com/sfo/
│       ├── algorithm/    # DP algorithms (Knapsack, HeldKarp, NN+2Opt)
│       ├── config/       # Security, WebSocket, AppConfig, DataSeeder
│       ├── controller/   # REST APIs
│       ├── domain/       # MongoDB documents
│       ├── dto/          # Request/Response DTOs
│       ├── exception/    # Global exception handler
│       ├── repository/   # Spring Data MongoDB repos
│       └── service/      # Business logic + Geocoding + OSRM
└── frontend/         # React 18 + Vite + TailwindCSS + React Leaflet
    └── src/
        ├── api/          # Axios API functions
        ├── components/   # Shared components (Map, Layout)
        ├── features/     # Feature modules
        ├── store/        # Zustand state
        └── types/        # TypeScript definitions
```

---

## Tech Stack

### Backend
- **Java 21** + **Spring Boot 3.2**
- **Spring Security** (stateless, CORS configured)
- **MongoDB** — all data persistence
- **Redis** — geocoding + OSRM response cache
- **WebSocket** (STOMP) — live driver location
- **Apache POI** — Excel upload
- **OpenCSV** — CSV upload
- **MapStruct** + **Lombok**
- **Springdoc OpenAPI** (Swagger UI)

### Frontend
- **React 18** + **Vite 5**
- **TailwindCSS 3** — dark glassmorphism design
- **React Leaflet 4** — OpenStreetMap map
- **TanStack Query** — data fetching + caching
- **Framer Motion** — animations
- **Recharts** — analytics charts
- **Zustand** — global state
- **SockJS + STOMP** — WebSocket driver tracking

### Free APIs (No Keys Required)
| API | Purpose |
|-----|---------|
| **OpenStreetMap** | Map tiles (dark/light/satellite) |
| **Nominatim** | Address → GPS coordinates |
| **OSRM** | Road-following route polyline |

---

## Optimization Engine

### Order Selection
```
2D Knapsack DP
  Input:  orders[], maxWeight, maxVolume
  Output: optimal order subset maximizing value + penalty_saved
  Score:  value + max_penalty × multiplier + priority_bonus
```

### Route Optimization
```
If stops ≤ 15:
  Held-Karp TSP (exact DP)
  State: dp[mask][current] = min distance
  Complexity: O(n² × 2ⁿ)

If stops > 15:
  Nearest Neighbor (greedy construction)
  + 2-Opt (local improvement)
  Complexity: O(n²)
```

### Integration Flow
```
1. Upload orders (CSV/Excel)
2. Nominatim geocodes addresses → MongoDB
3. Java Knapsack selects optimal orders
4. Java TSP finds optimal visiting sequence
5. OSRM generates road-following polyline
6. Leaflet displays on map
```

---

## Prerequisites

- **Java 21** (JAVA_HOME set)
- **Maven 3.9+**
- **Node.js 20+**
- **MongoDB** running on `localhost:27017`
- **Redis** running on `localhost:6379` (optional, app works without it)

---

## Running the Application

### Backend

```bash
cd backend
mvn clean install -DskipTests
mvn spring-boot:run
```

- API: http://localhost:8080/api
- Swagger: http://localhost:8080/swagger-ui.html

### Frontend

```bash
cd frontend
npm install
npm run dev
```

- App: http://localhost:5173

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/orders/upload/csv` | Upload orders from CSV |
| `POST` | `/api/orders/upload/excel` | Upload orders from Excel |
| `POST` | `/api/orders/geocode/retry` | Retry failed geocoding |
| `POST` | `/api/optimize` | Run full optimization |
| `POST` | `/api/simulate` | Run what-if simulation |
| `GET`  | `/api/routes/{id}` | Get optimization result |
| `GET`  | `/api/routes` | List recent routes |
| `GET`  | `/api/dashboard` | Dashboard KPIs |
| `POST` | `/api/tracking/location` | Update driver GPS |
| `GET`  | `/api/warehouses` | List warehouses |

### WebSocket
- Connect: `ws://localhost:8080/ws` (SockJS)
- Subscribe: `/topic/driver-location/{driverId}`
- Publish: `/app/driver-location`

---

## Testing with Sample Data

1. Start backend + frontend
2. Open http://localhost:5173
3. Go to **Orders** → Upload `sample-orders.csv` (included in root)
4. Wait ~30s for geocoding (Nominatim rate-limited to 1 req/sec)
5. Go to **Optimize Route**
6. Select warehouse: `Mumbai Central Hub`
7. Set vehicle params: Weight=5000kg, Volume=30m³
8. Click **Optimize** → watch the route appear on map

---

## Warehouse Demo Data

Auto-seeded on startup:
- **Mumbai Central Hub** (18.9388, 72.9450)
- **Andheri Fulfillment Center** (19.1109, 72.8724)
- **Pune Distribution Center** (18.7573, 73.8782)

---

## Features

### Map (React Leaflet + OpenStreetMap)
- Dark/Light/Satellite tile layers
- Animated route polyline from OSRM
- Color-coded markers (warehouse, selected, rejected, delivered, driver)
- Custom popups with order details
- Marker clustering
- Layer switcher
- Stats overlay

### Optimization
- 2D Knapsack order selection
- Held-Karp exact TSP (≤15 stops)
- Nearest Neighbor + 2-Opt heuristic (>15 stops)
- Auto algorithm selection
- What-if simulation (change truck size, fuel price, penalty)
- Route animation playback

### Live Tracking
- WebSocket live driver location
- Driver trail visualization
- Route simulation mode

### Dashboard
- Revenue / profit / fuel cost charts
- Order status pie chart
- Vehicle utilization bar chart
- KPI cards with trend indicators

---

## Notes

- **Nominatim** has a 1 request/second limit — geocoding happens async in background
- **OSRM public API** has no rate limits but may be slow — fallback to straight-line if unavailable
- **Redis** is optional — app functions without it (geocoding results won't be cached across restarts)
- The `DataSeeder` auto-creates demo warehouses, vehicles, and drivers if collections are empty
