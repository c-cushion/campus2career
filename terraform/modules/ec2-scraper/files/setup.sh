#!/bin/bash
# Log all output
exec > >(tee -a /var/log/user-data.log)
exec 2>&1

echo "Starting Adzuna Scraper Setup..."
echo "Detected OS: Amazon Linux 2023"

# Wait for cloud-init to finish (with timeout to prevent hanging)
timeout 30 cloud-init status --wait || true

# Update system
sudo yum update -y

# Install Node.js directly from Amazon Linux 2023 repos
sudo yum install -y nodejs

# Verify Node.js installation
echo "Node.js version: $(node --version)"
echo "NPM version: $(npm --version)"

# Create app directory
mkdir -p /home/ec2-user/scraper-service
cd /home/ec2-user/scraper-service

# Create package.json
cat > package.json << 'EOF'
{
  "name": "adzuna-scraper-service",
  "version": "1.0.0",
  "description": "Axios scraper for Adzuna job details",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "axios": "^1.6.0"
  }
}
EOF

# Install dependencies
echo "Installing npm packages..."
npm install

# Create the server script with automatic recovery
cat > server.js << 'EOF'
const express = require('express');
const axios = require('axios');

const app = express();
app.use(express.json());

// Configuration
const MAX_CONCURRENT = 3;
const REQUEST_TIMEOUT = 10000; // 10 seconds
const MAX_REQUEST_AGE = 30000; // 30 seconds
const STUCK_CHECK_INTERVAL = 5000; // Check every 5 seconds

// Request tracking
let activeRequests = new Map(); // Track active requests with timestamps
const requestQueue = [];

// Auto-recovery: Clean up stuck requests
setInterval(() => {
  const now = Date.now();
  let cleaned = 0;
  
  // Check all active requests
  for (const [id, request] of activeRequests.entries()) {
    const age = now - request.startTime;
    if (age > REQUEST_TIMEOUT + 5000) { // Give 5 extra seconds before cleaning
      console.log(`Cleaning stuck request ${id}, age: ${age}ms`);
      
      // Send timeout response
      if (request.res && !request.res.headersSent) {
        request.res.status(504).json({
          success: false,
          error: 'Request timeout - automatically cleared'
        });
      }
      
      activeRequests.delete(id);
      cleaned++;
    }
  }
  
  if (cleaned > 0) {
    console.log(`Cleaned ${cleaned} stuck requests. Active: ${activeRequests.size}`);
    // Process next requests
    processQueuedRequests();
  }
  
  // Clean old queued requests
  while (requestQueue.length > 0) {
    const age = now - requestQueue[0].timestamp;
    if (age > MAX_REQUEST_AGE) {
      const old = requestQueue.shift();
      if (!old.res.headersSent) {
        old.res.status(504).json({
          success: false,
          error: 'Request expired in queue'
        });
      }
    } else {
      break; // Rest are newer
    }
  }
}, STUCK_CHECK_INTERVAL);

// Process requests with concurrency control
async function processQueuedRequests() {
  while (activeRequests.size < MAX_CONCURRENT && requestQueue.length > 0) {
    const request = requestQueue.shift();
    processRequest(request);
  }
}

async function processRequest({ req, res, timestamp, id }) {
  // Double-check age
  if (Date.now() - timestamp > MAX_REQUEST_AGE) {
    if (!res.headersSent) {
      res.status(504).json({ success: false, error: 'Request too old' });
    }
    return;
  }
  
  // Track this request
  activeRequests.set(id, { req, res, startTime: Date.now() });
  
  try {
    const { redirectUrl } = req.body;
    console.log(`[${id}] Processing: ${redirectUrl} (Queue: ${requestQueue.length}, Active: ${activeRequests.size})`);
    
    const jobData = await scrapeWithAxios(redirectUrl);
    
    if (!res.headersSent) {
      res.json({ success: true, job: jobData });
      console.log(`[${id}] Success: ${jobData.title}`);
    }
  } catch (error) {
    console.error(`[${id}] Error:`, error.message);
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        error: error.message.includes('timeout') ? 'Scraping timeout' : 'Failed to scrape page'
      });
    }
  } finally {
    activeRequests.delete(id);
    // Process next request
    processQueuedRequests();
  }
}

async function scrapeWithAxios(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
  
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate, br',
        'DNT': '1',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1'
      },
      timeout: REQUEST_TIMEOUT,
      signal: controller.signal,
      maxRedirects: 5,
      validateStatus: (status) => status < 400
    });

    clearTimeout(timeout);
    const html = response.data;

    // Extract data using regex
    const extractText = (pattern) => {
      const match = html.match(pattern);
      return match ? match[1].trim() : '';
    };

    // Extract from meta tags and JSON-LD
    const title = extractText(/<title>([^<]+)<\/title>/) ||
                  extractText(/"title"\s*:\s*"([^"]+)"/) ||
                  'No title found';

    const ogDescription = extractText(/<meta property="og:description" content="([^"]+)"/) || '';

    // Extract from JSON-LD schema
    const jsonLdMatch = html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/);
    let fullDescription = '';
    let company = '';

    if (jsonLdMatch) {
      try {
        const jsonLd = JSON.parse(jsonLdMatch[1]);
        fullDescription = jsonLd.description || '';
        company = jsonLd.hiringOrganization?.name || '';
      } catch (e) {
        console.log('JSON-LD parse error:', e.message);
      }
    }

    // Extract from body section
    const bodyMatch = html.match(/<section class="adp-body[^>]*>(.+?)<\/section>/s);
    if (bodyMatch) {
      fullDescription = bodyMatch[1]
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    return {
      title: title.replace(' Job in UK', '').trim(),
      company: company || extractText(/"hiringOrganization"\s*:\s*{\s*"name"\s*:\s*"([^"]+)"/) || 'Unknown',
      description: fullDescription || ogDescription,
      pageTitle: title,
      url: url
    };

  } catch (error) {
    clearTimeout(timeout);
    if (controller.signal.aborted) {
      throw new Error('Request timeout');
    }
    throw error;
  }
}

// Endpoints
app.post('/scrape-adzuna', (req, res) => {
  if (!req.body.redirectUrl) {
    return res.status(400).json({
      success: false,
      error: 'Missing redirectUrl in request body'
    });
  }

  const request = {
    req,
    res,
    timestamp: Date.now(),
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  };

  requestQueue.push(request);
  console.log(`Request ${request.id} queued. Queue: ${requestQueue.length}, Active: ${activeRequests.size}`);
  
  processQueuedRequests();
});

app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    activeRequests: activeRequests.size,
    queueLength: requestQueue.length,
    maxConcurrent: MAX_CONCURRENT,
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    timestamp: new Date().toISOString()
  });
});

app.get('/test', (req, res) => {
  res.json({
    message: 'Scraper service with auto-recovery is running!',
    activeRequests: activeRequests.size,
    queueLength: requestQueue.length,
    timestamp: new Date().toISOString()
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Scraper service with auto-recovery running on port ${PORT}`);
  console.log(`Max concurrent requests: ${MAX_CONCURRENT}`);
  console.log(`Request timeout: ${REQUEST_TIMEOUT}ms`);
});
EOF

# Set ownership
sudo chown -R ec2-user:ec2-user /home/ec2-user/scraper-service

# Install PM2
echo "Installing PM2..."
sudo npm install -g pm2

# Create logs directory
mkdir -p /home/ec2-user/scraper-service/logs

# Start the service with PM2 with auto-restart on failure
echo "Starting service with PM2..."
cd /home/ec2-user/scraper-service
pm2 start server.js --name adzuna-scraper --max-memory-restart 300M --restart-delay 5000
pm2 save

# Setup PM2 to start on boot
pm2 startup systemd -u ec2-user --hp /home/ec2-user
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u ec2-user --hp /home/ec2-user

echo "Setup complete!"
echo "Service should be running on port 3000 with auto-recovery"
echo "Check status with: pm2 status"
echo "View logs with: pm2 logs adzuna-scraper"