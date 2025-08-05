# Use official Puppeteer image (with Chromium preinstalled)
FROM ghcr.io/puppeteer/puppeteer:latest

# Create app directory
WORKDIR /app

# Copy only package files first and install
COPY package*.json ./
RUN npm install

# Copy rest of the code
COPY . .

# Build your code
RUN npm run build

# Expose the port
EXPOSE 8000

# Start server
CMD ["npm", "run", "start"]
