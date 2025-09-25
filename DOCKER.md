# Docker Setup for Automated Class Booking

This project can be run in Docker to avoid system dependency issues, especially on WSL2.

## Quick Start

### Option 1: Using Docker Compose (Recommended)

```bash
# Build and start the application
docker-compose up --build

# Run in background
docker-compose up -d --build

# View logs
docker-compose logs -f

# Stop the application
docker-compose down
```

### Option 2: Using Docker directly

```bash
# Build the image
docker build -t automated-class-booking .

# Run the container
docker run -p 3001:3001 -p 5173:5173 -v $(pwd):/app automated-class-booking

# Run with database persistence
docker run -p 3001:3001 -p 5173:5173 -v $(pwd):/app -v $(pwd)/database.sqlite:/app/database.sqlite automated-class-booking
```

## Accessing the Application

- **Frontend**: http://localhost:8081
- **API**: http://localhost:8080
- **Health Check**: http://localhost:8080/api/health

## Docker Features

- ✅ All system dependencies pre-installed
- ✅ Google Chrome pre-installed and configured
- ✅ Puppeteer optimized for containerized environment
- ✅ Non-root user for security
- ✅ Volume mounting for development
- ✅ Database persistence
- ✅ Screenshot debugging enabled

## Troubleshooting

### If you get permission errors:

```bash
# Fix file permissions
sudo chown -R $USER:$USER .
```

### If you need to rebuild:

```bash
# Remove old containers and images
docker-compose down --rmi all

# Rebuild from scratch
docker-compose up --build --force-recreate
```

### View container logs:

```bash
# View all logs
docker-compose logs

# View specific service logs
docker-compose logs app

# Follow logs in real-time
docker-compose logs -f app
```

## Development

The Docker setup includes:

- Hot reloading for development
- Volume mounting for live code changes
- Database persistence across container restarts
- Screenshot debugging in `/app/screenshots/`

## Production Considerations

For production deployment, consider:

- Using a production database (PostgreSQL, MySQL)
- Setting up proper environment variables
- Using Docker secrets for sensitive data
- Setting up proper logging and monitoring
- Using a reverse proxy (nginx)
