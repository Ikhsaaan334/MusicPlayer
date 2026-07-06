FROM node:20-bookworm-slim

# Set working directory
WORKDIR /app

# Install ffmpeg (required by youtube-dl-exec / yt-dlp) 
# and build tools (sometimes required for compiling SQLite dependencies)
RUN apt-get update && \
    apt-get install -y ffmpeg python3 make g++ && \
    rm -rf /var/lib/apt/lists/*

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy all project files
COPY . .

# Build the Next.js application
RUN npm run build

# Ensure the data directory exists for the SQLite database
# This directory should be mounted as a volume when running the container
RUN mkdir -p /app/data

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000

# Expose the application port
EXPOSE 3000

# Command to run on container start:
# 1. Run database migrations to ensure tables exist
# 2. Start the Next.js production server
CMD npm run db:migrate && npm start
