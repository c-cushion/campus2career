// adzuna_job_fetcher/index.js
const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');
const axios = require('axios');
const chromium = require('chrome-aws-lambda');
const puppeteer = require('puppeteer-core');

const secretsClient = new SecretsManagerClient({});
let secretsCache = {};

async function getSecretValue(secretName) {
    if (secretsCache[secretName]) {
        return secretsCache[secretName];
    }
    
    const command = new GetSecretValueCommand({ SecretId: secretName });
    const response = await secretsClient.send(command);
    const secret = JSON.parse(response.SecretString);
    secretsCache[secretName] = secret;
    return secret;
}

async function scrapeFullDescription(redirectUrl) {
    let browser = null;
    
    try {
        browser = await puppeteer.launch({
            args: chromium.args,
            defaultViewport: chromium.defaultViewport,
            executablePath: await chromium.executablePath,
            headless: chromium.headless
        });
        
        const page = await browser.newPage();
        await page.goto(redirectUrl, { waitUntil: 'networkidle2', timeout: 30000 });
        
        // Wait for redirect
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        const currentUrl = page.url();
        console.log(`Navigated to: ${currentUrl}`);
        
        // Extract full description
        const fullDescription = await page.evaluate(() => {
            const selectors = [
                '.job-description',
                '.jobDescription',
                '[data-test="job-description"]',
                '#jobDescriptionText',
                '.description',
                'article'
            ];
            
            for (const selector of selectors) {
                const element = document.querySelector(selector);
                if (element && element.textContent.trim().length > 200) {
                    return element.textContent.trim();
                }
            }
            
            // Fallback to body text
            return document.body.innerText;
        });
        
        return fullDescription;
        
    } finally {
        if (browser) {
            await browser.close();
        }
    }
}

exports.handler = async (event) => {
    console.log('Adzuna Job Fetcher - Event:', JSON.stringify(event, null, 2));
    
    try {
        // Extract jobId and redirectUrl from event
        const { jobId, originalUrl } = event;
        
        if (!jobId) {
            return {
                statusCode: 400,
                body: JSON.stringify({
                    success: false,
                    error: 'Missing jobId'
                })
            };
        }
        
        // Remove 'adzuna_' prefix if present
        const actualJobId = jobId.replace('adzuna_', '');
        
        // Get Adzuna API credentials
        const adzunaSecret = await getSecretValue(process.env.ADZUNA_API_KEY);
        const appId = adzunaSecret['application-id'];
        const apiKey = adzunaSecret['application-key'];
        
        // First, get job from Adzuna API
        const url = `${process.env.ADZUNA_API_ENDPOINT}/jobs/gb/search/1?app_id=${appId}&app_key=${apiKey}&what=id:${actualJobId}`;
        
        console.log(`Fetching job ${actualJobId} from Adzuna API`);
        
        const response = await axios.get(url);
        
        if (!response.data.results || response.data.results.length === 0) {
            throw new Error('Job not found');
        }
        
        const job = response.data.results[0];
        
        // Try to get full description if truncated
        let fullDescription = job.description;
        
        if (job.description.endsWith('…') && job.redirect_url) {
            console.log('Description truncated, scraping full version...');
            try {
                fullDescription = await scrapeFullDescription(job.redirect_url);
                console.log(`Scraped ${fullDescription.length} chars (was ${job.description.length})`);
            } catch (scrapeError) {
                console.error('Scraping failed, using truncated:', scrapeError.message);
            }
        }
        
        // Transform to standard format
        const transformedJob = {
            jobId: `adzuna_${job.id}`,
            title: job.title,
            company: job.company.display_name,
            location: job.location.display_name,
            description: fullDescription,
            fullDescription: fullDescription,
            originalDescription: job.description,
            descriptionEnhanced: fullDescription !== job.description,
            salary: {
                min: job.salary_min,
                max: job.salary_max,
                currency: 'GBP'
            },
            category: job.category?.label,
            postedDate: job.created,
            applyUrl: job.redirect_url,
            source: 'adzuna',
            contractType: job.contract_type,
            contractTime: job.contract_time
        };
        
        return {
            statusCode: 200,
            body: JSON.stringify({
                success: true,
                job: transformedJob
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