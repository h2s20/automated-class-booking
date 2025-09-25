#!/bin/bash

# Start API server in background
echo "Starting API server on port 3001..."
npm run dev:api &
API_PID=$!

# Wait a moment for API server to start
sleep 2

# Start frontend server
echo "Starting frontend server on port 3000..."
npm run dev &
FRONTEND_PID=$!

# Function to cleanup on exit
cleanup() {
    echo "Stopping servers..."
    kill $API_PID $FRONTEND_PID 2>/dev/null
    exit
}

# Trap Ctrl+C
trap cleanup INT

echo "Both servers started!"
echo "API Server: http://localhost:3001"
echo "Frontend: http://localhost:3000"
echo "Press Ctrl+C to stop both servers"

# Wait for both processes
wait
