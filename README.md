# Automated Class Booking System

A modern web application for automated class booking management, built with React, Vite, Tailwind CSS, and Puppeteer for browser automation.

## 🚀 Features

- **Modern React Frontend**: Built with React 19 and Vite for fast development
- **Responsive Design**: Styled with Tailwind CSS v4 for a beautiful, mobile-first UI
- **Browser Automation**: Puppeteer with stealth plugins for realistic web automation
- **SQLite Database**: Lightweight database for storing classes and bookings
- **Environment Configuration**: Easy setup with environment variables
- **Anti-Detection**: Advanced stealth features to bypass bot detection
- **Scheduled Automation**: Automated class booking with configurable scheduling

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4
- **Backend**: Node.js with SQLite
- **Browser Automation**: Puppeteer with stealth plugins
- **Database**: SQLite3 with sqlite wrapper
- **Build Tool**: Vite
- **Styling**: Tailwind CSS v4
- **Automation**: Puppeteer-extra with stealth capabilities

## 📦 Installation

1. **Prerequisites**: Make sure you have Node.js v22.12.0 installed

   ```bash
   nvm use v22.12.0
   ```

2. **Install Dependencies**:

   ```bash
   npm install
   ```

3. **Environment Setup**:
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

## 🚀 Development

### Option 1: Local Development (Recommended for development)

Start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

### Option 2: Docker Development (Recommended for production-like testing)

If you're having issues with system dependencies (especially on WSL2), use Docker:

```bash
# Start the API in Docker
docker-compose up --build -d

# Start the frontend locally (connects to Docker API)
npm run dev
```

**Access Points:**

- **Frontend**: http://localhost:3000 (local)
- **API**: http://localhost:8080 (Docker)
- **Health Check**: http://localhost:8080/api/health

**Docker Benefits:**

- ✅ All system dependencies pre-installed
- ✅ Google Chrome pre-installed and configured
- ✅ Puppeteer optimized for containerized environment
- ✅ No WSL2 dependency issues
- ✅ Consistent environment across different systems
- ✅ Frontend runs locally (no permission issues)
- ✅ API runs in Docker (all dependencies available)

## 🌱 Database Seeding

Before running the application, you need to seed the database with initial data:

```bash
npm run seed
```

For a completely fresh start (drops existing database):

```bash
npm run seed:fresh
```

This will create the database tables and populate them with:

- **Users**: Default login credentials
- **Automations**: Sample automations for development
- **Schema**: All necessary database tables

### Default Login Credentials

After seeding, you can log in with:

- **Email**: `st_hattenberger@hotmail.com`
- **Password**: `password2025!`

Or use the admin account:

- **Email**: `admin@example.com`
- **Password**: `admin123!`

## 🧪 Testing & Debugging

If you're having issues with the database or frontend not showing data, use these debugging tools:

### **Debug Database Seeding**

Run the comprehensive debug script to check if seeding worked:

```bash
node debug-seeding.js
```

This will test:

- ✅ Database connection
- ✅ Table creation
- ✅ User creation
- ✅ Class creation
- ✅ Required classes (Tuesday/Thursday)
- ✅ API server status

### **Quick Database Test**

For a simple database check:

```bash
node simple-test.js
```

### **Full Seeding Test**

For complete seeding verification:

```bash
node test-seeding.js
```

### **API Endpoint Testing**

Test if the API endpoints are working correctly:

```bash
node test-api.js
```

### **Authenticated API Testing**

Test API endpoints with proper authentication:

```bash
node test-auth-api.js
```

### **Create Test Automation**

Create a test automation to verify the system works:

```bash
node create-test-automation.js
```

### **Fix Database Permissions**

If you get "SQLITE_READONLY" errors when deleting automations:

```bash
node fix-database-permissions.js
```

### **Common Issues & Solutions**

1. **Empty automations list**: Run `npm run seed` to create sample automations for development
2. **API server won't start**: Check for syntax errors in `src/server/api.js`
3. **Database not found**: Run `npm run seed` to create and populate database
4. **Authentication errors**: Verify JWT tokens are being sent correctly
5. **Frontend shows no data**: Check browser console for detailed logging (🔍, 📡, 📋, ✅, ❌)
6. **SQLITE_READONLY errors**: Run `node fix-database-permissions.js` to fix database permissions
7. **Cannot delete automations**: Check database permissions or try `npm run seed:fresh`

## 📝 Available Scripts

- `npm run dev` - Start development server
- `npm run dev:api` - Start API server only
- `npm run dev:full` - Start both frontend and API servers
- `npm run seed` - Seed database with initial data
- `npm run seed:fresh` - Drop database and seed fresh data
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## 🐳 Docker Setup

### Quick Start with Docker

1. **Start the application:**

   ```bash
   docker-compose up --build -d
   ```

2. **Check if it's running:**

   ```bash
   docker-compose ps
   ```

3. **View logs:**

   ```bash
   docker-compose logs -f
   ```

4. **Access the application:**
   - **Frontend**: http://localhost:8081
   - **API**: http://localhost:8080
   - **Health Check**: http://localhost:8080/api/health

### Docker Commands

```bash
# Start the application
docker-compose up -d

# Start with fresh build
docker-compose up --build -d

# View logs
docker-compose logs -f

# View logs for specific service
docker-compose logs -f app

# Stop the application
docker-compose down

# Stop and remove volumes
docker-compose down -v

# Rebuild from scratch
docker-compose down --rmi all
docker-compose up --build -d
```

### Docker Features

- ✅ **All system dependencies pre-installed** (no more `libnspr4.so` errors)
- ✅ **Google Chrome pre-installed and configured**
- ✅ **Puppeteer optimized for containerized environment**
- ✅ **Non-root user for security**
- ✅ **Volume mounting for development**
- ✅ **Database persistence**
- ✅ **Screenshot debugging enabled**

### Troubleshooting Docker

**If you get port conflicts:**

```bash
# Check what's using the ports
ss -tulpn | grep -E ":(8080|8081)"

# Kill processes using those ports
sudo lsof -ti:8080 | xargs kill -9
sudo lsof -ti:8081 | xargs kill -9
```

**If you get permission errors:**

```bash
# Fix file permissions
sudo chown -R $USER:$USER .
```

**If the container won't start:**

```bash
# Check Docker logs
docker-compose logs

# Rebuild from scratch
docker-compose down --rmi all
docker-compose up --build -d
```

## 🤖 Browser Automation

The system includes advanced browser automation capabilities:

- **Puppeteer with Stealth**: Anti-detection browser automation
- **Realistic Behavior**: Mimics human browsing patterns
- **Persistent Sessions**: Maintains login state between runs
- **Resource Optimization**: Blocks unnecessary resources for faster execution
- **User Agent Spoofing**: Realistic browser fingerprinting

### Automation Features:

- **Stealth Mode**: Bypasses common bot detection systems
- **Ad Blocking**: Blocks trackers and advertisements
- **Session Management**: Persistent browser sessions
- **Error Handling**: Comprehensive error reporting and logging

## 🗄️ Database

The application uses SQLite for data persistence with the following schema:

- **classes**: Store class information (name, instructor, capacity, timing)
- **bookings**: Manage class bookings (user info, booking status)
- **logs**: Track automation runs and errors

## 🔧 Configuration

Environment variables are configured in `.env`:

```env
# Database Configuration
DATABASE_URL=./database.sqlite

# Application Configuration
NODE_ENV=development
PORT=3000

# API Configuration
API_BASE_URL=http://localhost:3000/api

# Authentication Configuration
JWT_SECRET=your-secret-key-change-in-production

# Email Configuration (for notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Browser Automation Configuration
BROWSER_HEADLESS=false
BROWSER_TIMEOUT=30000
```

## 📁 Project Structure

```
automated-class-booking/
├── src/
│   ├── browser/          # Browser automation configuration
│   │   ├── config.js     # Puppeteer stealth configuration
│   │   ├── utils.js      # Browser automation utilities
│   │   ├── classBooking.js # Class booking automation logic
│   │   └── example.js    # Usage examples
│   ├── database/         # Database configuration and schema
│   │   └── config.js     # SQLite database setup
│   ├── App.jsx          # Main React component
│   ├── main.jsx         # React entry point
│   └── index.css        # Tailwind CSS v4 imports
├── .env                  # Environment variables
├── .env.example          # Environment template
├── .gitignore           # Git ignore rules
└── package.json         # Dependencies and scripts
```

## 🚀 Usage Examples

### Basic Browser Automation

```javascript
import ClassBookingAutomation from "./src/browser/classBooking.js";

const automation = new ClassBookingAutomation();
await automation.init();

const bookingDetails = {
  url: "https://booking-site.com",
  username: "your-username",
  password: "your-password",
  className: "Yoga Class",
  bookingTime: "10:00 AM",
};

await automation.bookClass(bookingDetails);
await automation.close();
```

### Browser Configuration

```javascript
import { createBrowser, createPage } from "./src/browser/config.js";

const browser = await createBrowser();
const page = await createPage(browser);
// Use page for automation...
await browser.close();
```
