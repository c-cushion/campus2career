const http = require('http');

exports.handler = async (event) => {
    console.log('Adzuna Job Fetcher - Event:', JSON.stringify(event, null, 2));
    
    try {
        // Extract redirectUrl and job from the event
        const { redirectUrl, job } = event;
        
        if (!redirectUrl) {
            return {
                statusCode: 400,
                body: JSON.stringify({
                    success: false,
                    error: 'Missing redirect URL'
                })
            };
        }
        
        // Get EC2 scraper URL from environment variables
        const scraperHost = process.env.SCRAPER_EC2_IP;
        if (!scraperHost) {
            throw new Error('SCRAPER_EC2_IP not configured');
        }
        
        const scraperPort = process.env.SCRAPER_EC2_PORT || '3000';
        const scraperUrl = `http://${scraperHost}:${scraperPort}/scrape-adzuna`;
        
        console.log(`Calling scraper at: ${scraperUrl}`);
        
        // Call EC2 scraper service - it only needs redirectUrl
        const scrapeResult = await makeRequest(scraperUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                redirectUrl: redirectUrl
            })
        });
        
        console.log('Scrape result:', JSON.stringify(scrapeResult, null, 2));
        
        // Check if scraping was successful
        if (!scrapeResult.success) {
            throw new Error(scrapeResult.error || 'Scraping failed');
        }
        
        // Extract the scraped job data
        const scrapedJob = scrapeResult.job;
        
        // Build enhanced job object combining original and scraped data
        const enhancedJob = {
            jobId: job?.id ? `adzuna_${job.id}` : 'unknown',
            title: scrapedJob.title || job?.title || 'Unknown Title',
            company: scrapedJob.company || job?.company?.display_name || 'Unknown Company',
            location: job?.location?.display_name || job?.location || 'Unknown Location',
            description: scrapedJob.description || job?.description || '',
            fullDescription: scrapedJob.description || job?.description || '',
            originalDescription: job?.description || '',
            descriptionEnhanced: !!scrapedJob.description,
            salary: job?.salary || {
                min: job?.salary_min,
                max: job?.salary_max,
                currency: 'GBP'
            },
            source: 'adzuna',
            scrapedAt: new Date().toISOString(),
            redirectUrl: redirectUrl,
            applyUrl: redirectUrl
        };
        
        // Return the enhanced job details
        return {
            statusCode: 200,
            body: JSON.stringify({
                success: true,
                job: enhancedJob
            })
        };
        
    } catch (error) {
        console.error('Error fetching Adzuna job:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};

function makeRequest(url, options = {}) {
    return new Promise((resolve, reject) => {
        const urlParts = new URL(url);
        const reqOptions = {
            hostname: urlParts.hostname,
            port: urlParts.port,
            path: urlParts.pathname,
            method: options.method || 'GET',
            headers: options.headers || {},
            timeout: 30000 // 30 second timeout for scraping
        };
        
        const req = http.request(reqOptions, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    if (res.statusCode !== 200) {
                        reject(new Error(parsed.error || `HTTP ${res.statusCode}: ${data}`));
                    } else {
                        resolve(parsed);
                    }
                } catch (e) {
                    // If response is not JSON, return raw data
                    if (res.statusCode !== 200) {
                        reject(new Error(`HTTP ${res.statusCode}: ${data}`));
                    } else {
                        resolve(data);
                    }
                }
            });
        });
        
        req.on('error', reject);
        req.on('timeout', () => {
            req.destroy();
            reject(new Error('Request timeout - EC2 scraper took too long'));
        });
        
        if (options.body) {
            req.write(options.body);
        }
        
        req.end();
    });
}