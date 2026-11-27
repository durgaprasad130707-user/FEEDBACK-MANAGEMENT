# Feedback Management System

A full-stack web application for collecting, managing, analyzing, and reporting user feedback across products, services, educational courses, and events.

## Features

### Standard Users
- Account registration and login (email/password with bcrypt hashing or Google Sign-In)
- Interactive 5-star rating form with category selection, comments, and improvement suggestions
- Automatic server-side sentiment classification (`Positive`: 4–5 stars, `Neutral`: 3 stars, `Negative`: 1–2 stars)
- Submission confirmation with reference ID
- Personal User Dashboard showing total submissions, average rating, sentiment counts, and full feedback history with Edit and Delete controls

### Administrators
- Dedicated Administrator Portal (`/admin-login`) with locked one-time initial admin setup and authorized Google SSO
- Admin Dashboard with 6 live database KPI cards (Total Users, Total Feedback, Average Rating, Positive, Neutral, Negative)
- Paginated Feedback Management Table with keyword search, category, star rating, sentiment, date range, and sort filters
- Detailed feedback viewer, moderation deletion, printable summary report, and filtered CSV export
- Interactive Analytics Dashboard powered by Chart.js (Category Pie Chart, 1–5 Star Ratings Bar Chart, Sentiment Doughnut Chart, Monthly Trend Line Chart)

## Project Structure

```text
├── server.ts                        # Express server + Vite dev / production static hosting
├── database/
│   └── schema.sql                   # Reference SQL schema
├── src/
│   ├── db/
│   │   ├── schema.ts                # Drizzle ORM table definitions (users, feedback, user_sessions)
│   │   ├── drizzle.config.ts        # Drizzle Kit migration config
│   │   ├── index.ts                 # PostgreSQL connection pool (Object Method)
│   │   ├── users.ts                 # User & session query helpers
│   │   └── feedback.ts              # Feedback CRUD, dashboards & analytics queries
│   ├── lib/
│   │   ├── firebase.ts              # Firebase Client SDK
│   │   ├── firebase-admin.ts        # Firebase Admin ID token verification
│   │   └── api.ts                   # Typed API client & CSV downloader
│   ├── middleware/
│   │   ├── authMiddleware.ts        # Bearer session + Firebase token verification
│   │   └── adminMiddleware.ts       # Administrator RBAC enforcement
│   ├── controllers/
│   │   ├── authController.ts
│   │   ├── feedbackController.ts
│   │   ├── dashboardController.ts
│   │   └── analyticsController.ts
│   ├── routes/
│   │   ├── authRoutes.ts
│   │   ├── feedbackRoutes.ts
│   │   ├── dashboardRoutes.ts
│   │   └── analyticsRoutes.ts
│   ├── components/                  # Navbar, AdminLayout, StarRating, SentimentLabel, Footer, Toast
│   ├── context/AuthContext.tsx      # In-memory token auth state
│   └── pages/                       # All 9 responsive pages
```

## REST API Endpoints

### Authentication
- `POST /api/auth/register` — Register a standard user account
- `POST /api/auth/login` — Authenticate user or admin with email/password
- `POST /api/auth/google` — Verify Firebase Google Sign-In ID token
- `POST /api/auth/logout` — Revoke server-side session token
- `GET /api/auth/me` — Fetch authenticated user profile
- `GET /api/auth/admin-setup/status` — Check whether initial admin setup is open
- `POST /api/auth/admin-setup` — One-time secure administrator account creation

### Feedback
- `POST /api/feedback` — Submit new feedback (authenticated)
- `GET /api/feedback` — List feedback (scoped to owner for users; full filtered/paginated list for admins)
- `GET /api/feedback/:id` — Fetch feedback detail (owner or admin)
- `PUT /api/feedback/:id` — Edit feedback entry (owner or admin)
- `DELETE /api/feedback/:id` — Delete feedback entry (owner or admin)
- `GET /api/feedback/export/csv` — Export filtered feedback report as CSV (admin only)

### Dashboards & Analytics
- `GET /api/dashboard/public` — Public overview metrics and recent highlights
- `GET /api/dashboard/user` — Personal user metrics and history
- `GET /api/dashboard/admin` — Organization-wide admin statistics
- `GET /api/analytics/summary` — Sentiment breakdown and service rankings (admin only)
- `GET /api/analytics/ratings` — 1–5 star rating distribution (admin only)
- `GET /api/analytics/categories` — Category distribution and average rating (admin only)
- `GET /api/analytics/trends` — Monthly feedback submissions over time (admin only)

## Local Setup & Commands

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables based on `.env.example`:
   - `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`
   - Optional `ADMIN_SETUP_KEY` to protect additional administrator provisioning
3. Apply the schema with Drizzle Kit:
   ```bash
   npx drizzle-kit push --config=src/db/drizzle.config.ts
   ```
4. Run in development mode:
   ```bash
   npm run dev
   ```
5. Build and start for production:
   ```bash
   npm run build
   npm start
   ```
