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

# Create package.json with axios instead of puppeteer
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

# Create the server script with axios
cat > server.js << 'EOF'
const express = require('express');
const axios = require('axios');

const app = express();
app.use(express.json());

// Simple HTML parsing without Puppeteer
async function scrapeWithAxios(url) {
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
      timeout: 30000
    });

    const html = response.data;

    // Extract data using regex (since we can't use DOM)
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
      // Remove HTML tags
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
    throw error;
  }
}

// Queue for requests
const requestQueue = [];
let isProcessing = false;

async function processNextRequest() {
  if (isProcessing || requestQueue.length === 0) return;

  isProcessing = true;
  const { req, res } = requestQueue.shift();

  try {
    const { redirectUrl } = req.body;
    console.log(`Processing: ${redirectUrl} (${requestQueue.length} in queue)`);

    const jobData = await scrapeWithAxios(redirectUrl);

    res.json({ success: true, job: jobData });
    console.log('Successfully scraped:', jobData.title);

  } catch (error) {
    console.error('Scraping error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  } finally {
    isProcessing = false;
    setTimeout(processNextRequest, 100);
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

  requestQueue.push({ req, res });
  console.log(`Request queued. Queue length: ${requestQueue.length}`);
  processNextRequest();
});

app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    isProcessing: isProcessing,
    queueLength: requestQueue.length,
    type: 'simple-scraper',
    uptime: process.uptime()
  });
});

app.get('/test', (req, res) => {
  res.json({
    message: 'Simple scraper service is running!',
    timestamp: new Date().toISOString()
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Simple scraper service running on port ${PORT}`);
});
EOF

# Set ownership
sudo chown -R ec2-user:ec2-user /home/ec2-user/scraper-service

# Install PM2
echo "Installing PM2..."
sudo npm install -g pm2

# Create logs directory
mkdir -p /home/ec2-user/scraper-service/logs

# Start the service with PM2
echo "Starting service with PM2..."
cd /home/ec2-user/scraper-service
pm2 start server.js --name adzuna-scraper
pm2 save

# Setup PM2 to start on boot
pm2 startup systemd -u ec2-user --hp /home/ec2-user
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u ec2-user --hp /home/ec2-user

echo "Setup complete!"
echo "Service should be running on port 3000"
echo "Check status with: pm2 status"
echo "View logs with: pm2 logs adzuna-scraper"