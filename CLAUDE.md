# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Development
- `npm run dev` - Start the Vite frontend development server on port 3000
- `npm run dev:api` - Start the Express API server on port 3001 (proxied via Vite as 8080)
- `npm run dev:full` - Run both frontend and API servers concurrently

### Database Operations
- `npm run seed` - Seed the SQLite database with initial data (users, automations)
- `npm run seed:fresh` - Drop existing database and seed fresh data

### Docker Development
- `docker-compose up --build -d` - Build and run API in Docker container
- `docker-compose logs -f` - View Docker container logs
- `docker-compose down` - Stop Docker containers

### Build & Preview
- `npm run build` - Build production bundle with Vite
- `npm run preview` - Preview production build

### Testing & Debugging
- `node test-seeding.js` - Verify database seeding
- `node test-api.js` - Test API endpoints
- `node test-auth-api.js` - Test authenticated API endpoints
- `node create-test-automation.js` - Create test automation
- `node fix-database-permissions.js` - Fix SQLite permission issues

## Architecture

This is a full-stack web application for automated class booking using browser automation:

### Frontend (React + Vite)
- **Entry**: `src/main.jsx` → `src/App.jsx`
- **Routing**: React Router DOM for client-side routing
- **Components**: Login, Dashboard, AutomationList, AutomationForm, ExecutionList
- **Styling**: Tailwind CSS v4 configured via `@tailwindcss/vite`
- **Dev Server**: Vite on port 3000, proxies `/api` requests to backend on port 8080

### Backend (Node.js + Express)
- **API Server**: `src/server/api.js` - RESTful API with JWT authentication (port 3001)
- **Database**: SQLite with async wrapper (`sqlite` + `sqlite3`)
- **Authentication**: JWT-based with bcrypt password hashing
- **CORS**: Configured for cross-origin requests

### Browser Automation (Puppeteer)
- **Core**: `src/services/puppeteer-executor.js` - Main execution engine for browser automation
- **Config**: `src/browser/config.js` - Puppeteer stealth configuration with anti-detection plugins
- **Services**: `src/services/automation.js` - Automation management and execution
- **Stealth Plugins**: adblocker, anonymize-ua, block-resources, recaptcha, stealth, user-data-dir

### Database Schema
- **Users**: Authentication and user management (id, email, password, name, created_at)
- **Automations**: Store automation configurations (id, name, type, config, script, user_id)
- **Executions**: Track automation runs (id, automation_id, status, started_at, completed_at, error_message)
- **ExecutionSteps**: Detailed step-by-step execution logs (id, execution_id, step_number, action, details, screenshot_path)

## Key Implementation Details

### API Authentication Flow
1. Login endpoint (`/api/auth/login`) validates credentials against database
2. Returns JWT token on successful authentication
3. Protected routes require `Authorization: Bearer <token>` header
4. Token verification middleware in `src/server/api.js`

### API Endpoints
- **Auth**: `/api/auth/login`, `/api/auth/verify`
- **Automations**: GET/POST `/api/automations`, GET/PUT/DELETE `/api/automations/:id`
- **Executions**: GET `/api/executions`, GET `/api/executions/:id`, DELETE `/api/executions/:id`
- **Execute**: POST `/api/automations/:id/execute` (triggers Puppeteer automation)
- **Health**: GET `/api/health` (Docker health check)

### Puppeteer Execution Architecture
- Uses puppeteer-extra with stealth plugins to bypass bot detection
- Executes user-defined automation scripts stored in database
- Captures screenshots at each step (stored in `assets/screenshots/`)
- Handles complex browser interactions (clicks, navigation, form filling)
- Session persistence with user data directories

### Frontend-Backend Communication
- All API calls use fetch with JWT token in Authorization header
- Frontend stores auth token in localStorage
- API responses include detailed error messages and status codes
- Vite proxy configuration redirects `/api` requests to backend server

### Default Credentials
- **User 1**: `st_hattenberger@hotmail.com` / `password2025!`
- **Admin**: `admin@example.com` / `admin123!`