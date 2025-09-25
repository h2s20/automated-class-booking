#!/bin/bash

# Docker startup script for automated class booking
echo "🐳 Starting Automated Class Booking in Docker..."

# Set environment variables
export NODE_ENV=development
export PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=false
export PUPPETEER_EXECUTABLE_PATH=/usr/bin/google-chrome-stable

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Initialize database
echo "🗄️ Initializing database..."
npm run seed

# Start the application
echo "🚀 Starting application..."
npm run dev:full
