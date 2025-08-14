// lambdacode/src/get_internship_data/index.js - Get internship data from Reed and Adzuna

const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');

// Initialize S3 client
const s3Client = new S3Client({});

// Initialize Secrets Manager client
const secretsClient = new SecretsManagerClient({});

// Get configuration from environment variables
const S3_BUCKET_NAME = process.env.S3_BUCKET_NAME;

// Cache for secrets to avoid multiple API calls
let secretsCache = {};

// Helper function to get secret value from Secrets Manager
async function getSecretValue(secretName) {
    // Check cache first
    if (secretsCache[secretName]) {
        return secretsCache[secretName];
    }
    
    try {
        console.log(`Fetching secret: ${secretName}`);
        
        const command = new GetSecretValueCommand({
            SecretId: secretName
        });
        
        const response = await secretsClient.send(command);
        
        // Parse the secret string (it's stored as JSON)
        const secret = JSON.parse(response.SecretString);
        
        // Cache the result
        secretsCache[secretName] = secret;
        
        console.log(`Successfully retrieved secret: ${secretName}`);
        return secret;
    } catch (error) {
        console.error(`Error retrieving secret ${secretName}:`, error);
        throw new Error(`Failed to retrieve secret: ${secretName}`);
    }
}

// Individual API configuration - only Reed and Adzuna
const getApiConfig = async () => {
    // Get the actual secret values if not using mock
    let reedApiKey = null;
    let adzunaApiKey = null;
    let adzunaAppId = null;
    
    const reedUseMock = process.env.REED_API_USE_MOCK === 'true';
    const adzunaUseMock = process.env.ADZUNA_API_USE_MOCK === 'true';
    
    try {
        // Only fetch secrets if not using mock data
        if (!reedUseMock && process.env.REED_API_KEY) {
            const reedSecret = await getSecretValue(process.env.REED_API_KEY);
            reedApiKey = reedSecret.api_key;
        }
        
        if (!adzunaUseMock && process.env.ADZUNA_API_KEY) {
            const adzunaSecret = await getSecretValue(process.env.ADZUNA_API_KEY);
            adzunaApiKey = adzunaSecret['application-key'];
            adzunaAppId = adzunaSecret['application-id'];
        }
    } catch (error) {
        console.error('Error fetching secrets:', error);
        throw error;
    }
    
    return {
        reed: {
            enabled: process.env.REED_API_ENABLED !== 'false',
            useMock: reedUseMock,
            apiKey: reedApiKey,
            endpoint: process.env.REED_API_ENDPOINT || 'https://www.reed.co.uk/api/1.0'
        },
        adzuna: {
            enabled: process.env.ADZUNA_API_ENABLED !== 'false',
            useMock: adzunaUseMock,
            apiKey: adzunaApiKey,
            appId: adzunaAppId,
            endpoint: process.env.ADZUNA_API_ENDPOINT || 'https://api.adzuna.com/v1/api'
        }
    };
};

exports.handler = async (event) => {
    console.log('Get Internship Data - Event:', JSON.stringify(event, null, 2));
    
    // CORS headers
    const headers = {
        'Access-Control-Allow-Origin': 'http://localhost:3000',
        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
        'Access-Control-Allow-Methods': 'GET,OPTIONS',
        'Access-Control-Allow-Credentials': true
    };
    
    // Handle OPTIONS request for CORS
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ message: 'CORS preflight successful' })
        };
    }
    
    try {
        // Extract user ID from Cognito authorizer
        const claims = event.requestContext?.authorizer?.claims;
        if (!claims || !claims.sub) {
            return {
                statusCode: 401,
                headers,
                body: JSON.stringify({
                    success: false,
                    error: 'Unauthorized - no user claims found'
                })
            };
        }
        
        const userId = claims.sub;
        const userEmail = claims.email || 'unknown';
        
        console.log(`Fetching internship data for user: ${userId} (${userEmail})`);
        
        // Validate S3 bucket configuration
        if (!S3_BUCKET_NAME) {
            throw new Error('S3_BUCKET_NAME environment variable not set');
        }
        
        // Parse query parameters
        const queryParams = event.queryStringParameters || {};
        const searchQuery = queryParams.q || queryParams.query || '';
        const location = queryParams.location || '';
        const limit = Math.min(parseInt(queryParams.limit) || 100, 500); // Max 500 results
        const sources = queryParams.sources ? queryParams.sources.split(',') : ['all'];
        
        // Additional filter parameters
        const salary_min = queryParams.salary_min;
        const salary_max = queryParams.salary_max;
        const employment_type = queryParams.employment_type || 'internship';
        
        console.log('Query params:', { 
            searchQuery, 
            location, 
            limit, 
            sources,
            salary_min,
            salary_max,
            employment_type
        });
        
        // Build filters object
        const filters = {
            searchQuery,
            location,
            limit,
            salary_min,
            salary_max,
            employment_type
        };
        
        // Get API configuration - now await this
        const apiConfig = await getApiConfig();
        
        // Override config if specific sources requested
        if (sources.length > 0 && !sources.includes('all')) {
            Object.keys(apiConfig).forEach(key => {
                if (!sources.includes(key)) {
                    apiConfig[key].enabled = false;
                }
            });
        }
        
        console.log('API Config:', Object.entries(apiConfig).reduce((acc, [key, config]) => {
            acc[key] = { enabled: config.enabled, useMock: config.useMock };
            return acc;
        }, {}));
        
        // Fetch data from all enabled sources in parallel
        const dataPromises = [];
        const enabledSources = [];
        
        if (apiConfig.reed.enabled) {
            enabledSources.push('reed');
            dataPromises.push(fetchReedData(apiConfig.reed, filters));
        }
        
        if (apiConfig.adzuna.enabled) {
            enabledSources.push('adzuna');
            dataPromises.push(fetchAdzunaData(apiConfig.adzuna, filters));
        }
        
        // Wait for all data sources to complete
        const results = await Promise.allSettled(dataPromises);
        
        // Process results and combine data
        let allJobs = [];
        const sourceResults = {};
        
        results.forEach((result, index) => {
            const sourceName = enabledSources[index];
            
            if (result.status === 'fulfilled') {
                sourceResults[sourceName] = {
                    success: true,
                    count: result.value.length,
                    usedMock: apiConfig[sourceName].useMock,
                    jobs: result.value
                };
                allJobs = allJobs.concat(result.value);
                console.log(`${sourceName}: Successfully fetched ${result.value.length} jobs`);
            } else {
                console.error(`Error from ${sourceName}:`, result.reason);
                sourceResults[sourceName] = {
                    success: false,
                    error: result.reason.message,
                    count: 0,
                    usedMock: apiConfig[sourceName].useMock,
                    jobs: []
                };
            }
        });
        
        // Sort by posted date (most recent first)
        allJobs.sort((a, b) => {
            const dateA = new Date(a.posted_date);
            const dateB = new Date(b.posted_date);
            return dateB - dateA;
        });
        
        // Apply limit
        const limitedJobs = allJobs.slice(0, limit);
        
        // Build response
        const responseData = {
            success: true,
            query: {
                searchQuery,
                location,
                limit,
                sources: sources,
                salary_min,
                salary_max,
                employment_type
            },
            results: {
                total: limitedJobs.length,
                totalBeforeFilters: allJobs.length,
                jobs: limitedJobs
            },
            sources: sourceResults,
            metadata: {
                enabledSources: enabledSources,
                timestamp: new Date().toISOString(),
                requestId: event.requestContext?.requestId,
                userId: userId
            }
        };
        
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify(responseData)
        };
        
    } catch (error) {
        console.error('Error:', error);
        
        return {
            statusCode: error.statusCode || 500,
            headers,
            body: JSON.stringify({
                success: false,
                error: error.message,
                details: process.env.NODE_ENV === 'development' ? error.stack : undefined
            })
        };
    }
};

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

// Helper function to read mock data from S3
async function readMockDataFromS3(fileName) {
    try {
        console.log(`Attempting to read ${fileName} from bucket: ${S3_BUCKET_NAME}`);
        
        const command = new GetObjectCommand({
            Bucket: S3_BUCKET_NAME,
            Key: `wiremock-data/${fileName}`
        });
        
        console.log(`S3 command created for: s3://${S3_BUCKET_NAME}/wiremock-data/${fileName}`);
        
        const response = await s3Client.send(command);
        console.log(`S3 response received, reading body...`);
        
        const data = await response.Body.transformToString();
        console.log(`File content length: ${data.length} characters`);
        
        return JSON.parse(data);
    } catch (error) {
        console.error(`Detailed S3 error for ${fileName}:`, {
            message: error.message,
            code: error.Code,
            statusCode: error.$metadata?.httpStatusCode,
            requestId: error.$metadata?.requestId
        });
        throw new Error(`Failed to load mock data: ${fileName} - ${error.message}`);
    }
}

// Helper function to make HTTP requests (for real API calls)
async function makeHttpRequest(url, options = {}) {
    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        if (!response.ok) {
            // Try to get error details from response
            let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
            try {
                const errorBody = await response.text();
                if (errorBody) {
                    errorMessage += ` - ${errorBody}`;
                }
            } catch (e) {
                // Ignore if we can't read the body
            }
            throw new Error(errorMessage);
        }
        
        return await response.json();
    } catch (error) {
        console.error('HTTP request failed:', error);
        throw error;
    }
}

// =============================================================================
// API-SPECIFIC FETCH FUNCTIONS
// =============================================================================

async function fetchReedData(config, filters) {
    if (config.useMock) {
        console.log('Fetching Reed data from S3 mock');
        const mockData = await readMockDataFromS3('reed-api-data.json');
        
        // Filter mock data
        let filteredResults = mockData.results;
        
        if (filters.searchQuery) {
            const searchLower = filters.searchQuery.toLowerCase();
            filteredResults = filteredResults.filter(job =>
                job.jobTitle.toLowerCase().includes(searchLower) ||
                job.jobDescription.toLowerCase().includes(searchLower) ||
                job.employerName.toLowerCase().includes(searchLower)
            );
        }
        
        if (filters.location) {
            const locationLower = filters.location.toLowerCase();
            filteredResults = filteredResults.filter(job =>
                job.locationName.toLowerCase().includes(locationLower)
            );
        }
        
        filteredResults = filteredResults.slice(0, Math.min(filters.limit, 100));
        
        return filteredResults.map(transformReedJob);
    } else {
        console.log('Fetching Reed data from real API');
        
        if (!config.apiKey) {
            throw new Error('Reed API key not available');
        }
        
        // Build keywords - avoid empty spaces
        const keywords = filters.searchQuery ? 
            `${filters.searchQuery} internship` : 
            'internship';
        
        const params = new URLSearchParams({
            keywords: keywords,
            resultsToTake: Math.min(filters.limit, 100)
        });
        
        if (filters.location) params.append('locationName', filters.location);
        if (filters.salary_min) params.append('minimumSalary', filters.salary_min);
        if (filters.salary_max) params.append('maximumSalary', filters.salary_max);
        
        const url = `${config.endpoint}/search?${params.toString()}`;
        const auth = Buffer.from(config.apiKey + ':').toString('base64');
        
        console.log('Making Reed API request to:', url);
        
        const data = await makeHttpRequest(url, { 
            headers: { 'Authorization': `Basic ${auth}` }
        });
        
        return data.results.map(transformReedJob);
    }
}

async function fetchAdzunaData(config, filters) {
    if (config.useMock) {
        console.log('Fetching Adzuna data from S3 mock');
        const mockData = await readMockDataFromS3('adzuna-api-data.json');
        
        // Filter mock data
        let filteredResults = mockData.results;
        
        if (filters.searchQuery) {
            const searchLower = filters.searchQuery.toLowerCase();
            filteredResults = filteredResults.filter(job =>
                job.title.toLowerCase().includes(searchLower) ||
                job.description.toLowerCase().includes(searchLower) ||
                job.company.display_name.toLowerCase().includes(searchLower)
            );
        }
        
        if (filters.location) {
            const locationLower = filters.location.toLowerCase();
            filteredResults = filteredResults.filter(job =>
                job.location.display_name.toLowerCase().includes(locationLower)
            );
        }
        
        filteredResults = filteredResults.slice(0, Math.min(filters.limit, 100));
        
        const transformedJobs = filteredResults.map(transformAdzunaJob);
        
        // Log Adzuna redirect URLs
        console.log('=== ADZUNA REDIRECT URLs (MOCK) ===');
        transformedJobs.forEach((job, index) => {
            console.log(`Adzuna Job ${index + 1}: ${job.apply_url || 'No URL'}`);
        });
        console.log('=== END ADZUNA URLs ===');
        
        return transformedJobs;
    } else {
        console.log('Fetching Adzuna data from real API');
        
        if (!config.apiKey || !config.appId) {
            throw new Error('Adzuna API credentials not available');
        }
        
        // Build what parameter - avoid empty spaces
        const what = filters.searchQuery ? 
            `${filters.searchQuery} internship` : 
            'internship';
        
        const params = new URLSearchParams({
            app_id: config.appId,
            app_key: config.apiKey,
            what: what,
            results_per_page: Math.min(filters.limit, 100)
        });
        
        if (filters.location) params.append('where', filters.location);
        // Re-enable salary filters for Adzuna
        if (filters.salary_min) params.append('salary_min', filters.salary_min);
        if (filters.salary_max) params.append('salary_max', filters.salary_max);
        
        const url = `${config.endpoint}/jobs/gb/search/1?${params.toString()}`;
        
        console.log('Making Adzuna API request to:', url.replace(config.apiKey, 'REDACTED'));
        
        try {
            const data = await makeHttpRequest(url);
            const transformedJobs = data.results.map(transformAdzunaJob);
            
            // Log Adzuna redirect URLs
            console.log('=== ADZUNA REDIRECT URLs (REAL API) ===');
            transformedJobs.forEach((job, index) => {
                console.log(`Adzuna Job ${index + 1}: ${job.apply_url || 'No URL'}`);
            });
            console.log(`Total Adzuna jobs found: ${transformedJobs.length}`);
            console.log('=== END ADZUNA URLs ===');
            
            return transformedJobs;
        } catch (error) {
            console.error('Adzuna API error:', error.message);
            // Log the response body if available for debugging
            throw error;
        }
    }
}

// =============================================================================
// DATA TRANSFORMATION FUNCTIONS TO UNIFIED FORMAT
// =============================================================================

function transformReedJob(job) {
    return {
        jobId: `reed_${job.jobId}`,
        title: job.jobTitle,
        company: job.employerName,
        location: {
            display: job.locationName,
            city: job.locationName,
            state: null,
            country: 'UK',
            coordinates: { lat: null, lng: null }
        },
        description: job.jobDescription,
        salary: {
            min: job.minimumSalary ? Math.round(job.minimumSalary / 2080) : null, // Convert annual to hourly (approx)
            max: job.maximumSalary ? Math.round(job.maximumSalary / 2080) : null,
            currency: job.currency,
            period: 'annually',
            display: job.minimumSalary && job.maximumSalary ? 
                `£${job.minimumSalary.toLocaleString()}-£${job.maximumSalary.toLocaleString()}/year` : null
        },
        employment_type: 'internship',
        posted_date: convertReedDate(job.date),
        expiration_date: convertReedDate(job.expirationDate),
        apply_url: job.jobUrl,
        is_remote: false,
        requirements: [],
        benefits: [],
        category: 'General',
        source: 'reed-api'
    };
}

function transformAdzunaJob(job) {
    return {
        jobId: `adzuna_${job.id}`,
        title: job.title,
        company: job.company.display_name,
        location: {
            display: job.location.display_name,
            city: job.location.area[job.location.area.length - 1],
            state: job.location.area.length > 2 ? job.location.area[job.location.area.length - 2] : null,
            country: job.location.area[0],
            coordinates: { 
                lat: job.latitude, 
                lng: job.longitude 
            }
        },
        description: job.description,
        salary: {
            min: job.salary_min ? Math.round(job.salary_min / 2080) : null, // Convert annual to hourly
            max: job.salary_max ? Math.round(job.salary_max / 2080) : null,
            currency: 'GBP',
            period: 'annually',
            display: job.salary_min && job.salary_max ? 
                `£${job.salary_min.toLocaleString()}-£${job.salary_max.toLocaleString()}/year` : null
        },
        employment_type: 'internship',
        posted_date: job.created,
        expiration_date: null,
        apply_url: job.redirect_url,
        is_remote: false,
        requirements: [],
        benefits: [],
        category: job.category.label,
        source: 'adzuna-api'
    };
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

// Helper function to convert Reed date format (DD/MM/YYYY) to ISO
function convertReedDate(dateStr) {
    if (!dateStr) return null;
    const [day, month, year] = dateStr.split('/');
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T00:00:00Z`;
}

// Helper function to extract salary numbers from various formats
function extractSalaryNumber(salaryStr, type) {
    if (!salaryStr) return null;
    
    // Handle formats like "£12.50/hour", "$25/hour", "£18000-£22000/year"
    const numbers = salaryStr.match(/[\d,]+\.?\d*/g);
    if (!numbers) return null;
    
    const cleanNumbers = numbers.map(n => parseFloat(n.replace(/,/g, '')));
    
    if (type === 'min') return cleanNumbers[0] || null;
    if (type === 'max') return cleanNumbers[1] || cleanNumbers[0] || null;
    
    return cleanNumbers[0] || null;
}