# Consumely

A full-stack personal care and consumable inventory tracker built with **React + TypeScript** and **Spring Boot + Supabase**. Consumely helps you track active stock, backup stash packs, daily consumption pace, expiration risk, and restock timelines.

## Preview
<img src="./assets/dashboard.png" width="800" alt="Consumely Dashboard">
<img src="./assets/inventory.png" width="800" alt="Consumely Inventory">

---

## Key Features

- **Dashboard**:
  - **KPI Summary Cards**: Total Products, Monthly Consumption Cost, Needs Attention, and Average Product Lifespan with click-through navigation.
  - **Consumption Forecast**: Visualizes actual vs. projected restock spending over upcoming months.
  - **Purchase Advice**: Prioritizes expired, out-of-stock, low-stock, expiring-soon, and unboxed stash items.
  - **Runout Timeline**: Chronological restock schedule grouped by urgency (`<= 7 days`, `8–30 days`, `> 30 days`) with estimated budget and one-click `+ Restock`.
  - **Product Tracking**: Displays the 5 lowest-lifespan products with inline restock, unbox, undo, edit, and activity history.
- **My Products (`/products`)**:
  - Full CRUD inventory management with `react-hook-form` + `zod` validation and live lifespan analytics preview.
  - Status & condition filtering (`Healthy`, `In Stock`, `Low Stock`, `Critical`, `Expiring Soon`, `Expired`, `Out of Stock`), search, sorting, and pagination.
  - Active stock & backup stash tracking (`Unbox`, `Restock`, `Mark Empty`, `Empty Stash`, and `sonner` Undo actions) with per-product activity history logs.
- **Shopping List (`/shopping-list`)**:
  - Automatically synced with the Runout Timeline for `Out of Stock`, `Low Stock`, `Expired`, `Expiring Soon`, and `0 Backup` items.
  - Multi-select checkboxes, per-item purchase quantity steppers, and a sticky purchase summary (`Proceed to Restock`) that updates stock, purchase date, and expiration date in one batch.
- **Authentication**:
  - Supabase email/password authentication (`Sign In` / `Create Account` / `Forgot Password`) with cryptographic JWT verification (JWKS `ES256`/`RS256`/`EdDSA` + optional `HS256`, issuer, and audience checks) on the Spring Boot backend.

---

## Tech Stack

### Frontend (`frontend/`)
- **React 19** + **TypeScript** + **Vite 8**
- **Tailwind CSS v4** + **Lucide React**
- **@tanstack/react-query** (server state & cache synchronization)
- **react-hook-form** + **zod** (form state & schema validation)
- **date-fns** (calendar math & date formatting)
- **sonner** (toast notifications & inline undo actions)
- **@supabase/supabase-js** (client authentication)

### Backend (`backend/`)
- **Java 21** + **Spring Boot 4.1.3**
- **Spring Web MVC** + **Spring Data JPA / Hibernate**
- **Spring Security** + **Nimbus JOSE JWT** (JWKS signature, `iss`, `aud`, and `exp` verification)
- **PostgreSQL** (Supabase) in runtime, **H2** in-memory database for automated tests

---

## Project Structure

```text
Consumely/
├── frontend/
│   └── src/
│       ├── components/
│       │   ├── auth/          # ProtectedRoute, UserProfileDropdown
│       │   ├── common/        # ConditionBadge, CustomDropdown, ProductThumbnail, RestockAlertRow
│       │   ├── dashboard/     # StatCard, ForecastCard, PurchaseAdvice, RunoutTimeline, UsageTracking
│       │   ├── layout/        # DashboardLayout, Header, Sidebar
│       │   ├── products/      # ProductTableView, ProductFormModal, ProductDetailModal, DeleteConfirmModal, etc.
│       │   └── shopping/      # ShoppingListView
│       ├── context/           # AuthContext, authContextDef, useAuth
│       ├── hooks/             # useProductsQuery, useProductActions
│       ├── pages/             # Dashboard, Login, MyProducts, ShoppingList
│       ├── schemas/           # Zod validation schemas (productSchema)
│       ├── services/          # productApi, productStorage, supabaseClient
│       ├── types/             # auth, product, shopping
│       └── utils/             # dateUtils, formatters, restockAlerts, stringUtils
└── backend/
    └── src/
        ├── main/java/com/consumely/backend/
        │   ├── config/        # SecurityConfig, CorsConfig, DatabaseMigrationConfig, AppProperties
        │   ├── controller/    # AuthController, ProductController
        │   ├── dto/           # Request & Response DTOs
        │   ├── entity/        # Product, User
        │   ├── exception/     # GlobalExceptionHandler, ResourceNotFoundException, ErrorResponse
        │   ├── repository/    # ProductRepository, UserRepository
        │   ├── security/      # SupabaseAuthFilter, CurrentUserService, OAuth2 handlers
        │   └── service/       # ProductService & ProductServiceImpl
        └── test/java/com/consumely/backend/
```

---

## Getting Started

### Prerequisites
- **Node.js** 20+ and **npm**
- **Java 21** (Maven Wrapper `mvnw` / `mvnw.cmd` included)
- A **Supabase** project (for Auth and PostgreSQL)

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
```
Fill in `backend/.env` with your PostgreSQL connection string, credentials, and `SUPABASE_URL`:
```env
SPRING_DATASOURCE_URL=jdbc:postgresql://<host>:5432/postgres?sslmode=require
SPRING_DATASOURCE_USERNAME=your_database_username
SPRING_DATASOURCE_PASSWORD=your_database_password
SUPABASE_URL=https://your-project-id.supabase.co
FRONTEND_URL=http://localhost:5173
```
Run the backend server:
```bash
# Windows
.\mvnw.cmd spring-boot:run

# macOS / Linux
./mvnw spring-boot:run
```
The API starts on `http://localhost:8080`.

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
```
Fill in `frontend/.env`:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_BACKEND_URL=http://localhost:8080
```
Install dependencies and start the dev server:
```bash
npm install
npm run dev
```
The app runs on `http://localhost:5173`.

### Demo Mode (no backend)
Set `VITE_DEMO_MODE=true` to run the frontend alone with sample products. There is no login, and changes are saved only in the visitor's browser.

To deploy the demo on Vercel, import the repository, set **Root Directory** to `frontend`, and add the environment variable `VITE_DEMO_MODE` = `true`.

---

## API Overview

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/auth/me` | Optional | Get authenticated user profile (`401` if anonymous) |
| `POST` | `/api/v1/auth/logout` | Public | Clear authentication / session |
| `GET` | `/api/v1/products` | Bearer JWT | List user products (`?search=&category=`) |
| `GET` | `/api/v1/products/{id}` | Bearer JWT | Get single user-owned product |
| `POST` | `/api/v1/products` | Bearer JWT | Create a new product |
| `PUT` | `/api/v1/products/{id}` | Bearer JWT | Update an existing product |
| `DELETE` | `/api/v1/products/{id}` | Bearer JWT | Delete a product |
