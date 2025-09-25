# Automated Class Booking System

A modern web application for automated class booking management, built with React, Vite, and Tailwind CSS.

## 🚀 Features

- **Modern React Frontend**: Built with React 19 and Vite for fast development
- **Responsive Design**: Styled with Tailwind CSS for a beautiful, mobile-first UI
- **SQLite Database**: Lightweight database for storing classes and bookings
- **Environment Configuration**: Easy setup with environment variables

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS
- **Backend**: Node.js with SQLite
- **Database**: SQLite3 with sqlite wrapper
- **Build Tool**: Vite
- **Styling**: Tailwind CSS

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

Start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## 📝 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## 🗄️ Database

The application uses SQLite for data persistence with the following schema:

- **classes**: Store class information (name, instructor, capacity, timing)
- **bookings**: Manage class bookings (user info, booking status)

## 🔧 Configuration

Environment variables are configured in `.env`:

```env
DATABASE_URL=./database.sqlite
NODE_ENV=development
PORT=3000
API_BASE_URL=http://localhost:3000/api
```

## 📁 Project Structure

```
automated-class-booking/
├── src/
│   ├── database/          # Database configuration and schema
│   ├── App.jsx           # Main React component
│   ├── main.jsx          # React entry point
│   └── index.css        # Tailwind CSS imports
├── .env                  # Environment variables
├── .env.example          # Environment template
└── package.json          # Dependencies and scripts
```
