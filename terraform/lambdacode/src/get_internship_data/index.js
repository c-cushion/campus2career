// lambdacode/src/get_internship_data/index.js - Get internship data from multiple sources

const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');

// Initialize S3 client
const s3Client = new S3Client({});

// Get configuration from environment variables
const S3_BUCKET_NAME = process.env.S3_BUCKET_NAME;

// Individual API configuration - each can be controlled separately
const getApiConfig = () => ({
    internships: {
        enabled: process.env.INTERNSHIPS_API_ENABLED !== 'false',
        useMock: process.env.INTERNSHIPS_API_USE_MOCK === 'true',
        apiKey: process.env.INTERNSHIPS_API_KEY,
        endpoint: process.env.INTERNSHIPS_API_ENDPOINT
    },
    jsearch: {
        enabled: process.env.JSEARCH_API_ENABLED !== 'false',
        useMock: process.env.JSEARCH_API_USE_MOCK === 'true',
        apiKey: process.env.JSEARCH_API_KEY,
        endpoint: process.env.JSEARCH_API_ENDPOINT
    },
    reed: {
        enabled: process.env.REED_API_ENABLED !== 'false',
        useMock: process.env.REED_API_USE_MOCK === 'true',
        apiKey: process.env.REED_API_KEY,
        endpoint: process.env.REED_API_ENDPOINT
    },
    adzuna: {
        enabled: process.env.ADZUNA_API_ENABLED !== 'false',
        useMock: process.env.ADZUNA_API_USE_MOCK === 'true',
        apiKey: process.env.ADZUNA_API_KEY,
        appId: process.env.ADZUNA_APP_ID,
        endpoint: process.env.ADZUNA_API_ENDPOINT
    },
    linkedin: {
        enabled: process.env.LINKEDIN_API_ENABLED !== 'false',
        useMock: process.env.LINKEDIN_API_USE_MOCK === 'true',
        apiKey: process.env.LINKEDIN_API_KEY,
        endpoint: process.env.LINKEDIN_API_ENDPOINT
    }
});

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
        const remoteOnly = queryParams.remote === 'true';
        const limit = Math.min(parseInt(queryParams.limit) || 100, 500); // Max 500 results
        const sources = queryParams.sources ? queryParams.sources.split(',') : ['all'];
        
        console.log('Query params:', { searchQuery, location, remoteOnly, limit, sources });
        
        // Get API configuration
        const apiConfig = getApiConfig();
        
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
        
        if (apiConfig.internships.enabled) {
            enabledSources.push('internships');
            dataPromises.push(fetchInternshipsData(apiConfig.internships, { searchQuery, location }));
        }
        
        if (apiConfig.jsearch.enabled) {
            enabledSources.push('jsearch');
            dataPromises.push(fetchJSearchData(apiConfig.jsearch, { searchQuery, location }));
        }
        
        if (apiConfig.reed.enabled) {
            enabledSources.push('reed');
            dataPromises.push(fetchReedData(apiConfig.reed, { searchQuery, location }));
        }
        
        if (apiConfig.adzuna.enabled) {
            enabledSources.push('adzuna');
            dataPromises.push(fetchAdzunaData(apiConfig.adzuna, { searchQuery, location }));
        }
        
        if (apiConfig.linkedin.enabled) {
            enabledSources.push('linkedin');
            dataPromises.push(fetchLinkedInData(apiConfig.linkedin, { searchQuery, location }));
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
        
        // Apply filters to the unified data
        let filteredJobs = allJobs;
        
        // Filter by search query
        if (searchQuery) {
            const searchLower = searchQuery.toLowerCase();
            filteredJobs = filteredJobs.filter(job => 
                job.title.toLowerCase().includes(searchLower) ||
                job.description.toLowerCase().includes(searchLower) ||
                job.company.toLowerCase().includes(searchLower) ||
                (job.requirements && job.requirements.some(req => 
                    req.toLowerCase().includes(searchLower)
                ))
            );
        }
        
        // Filter by location
        if (location) {
            const locationLower = location.toLowerCase();
            filteredJobs = filteredJobs.filter(job => 
                job.location.display.toLowerCase().includes(locationLower) ||
                (job.location.city && job.location.city.toLowerCase().includes(locationLower)) ||
                (job.location.state && job.location.state.toLowerCase().includes(locationLower))
            );
        }
        
        // Filter by remote only
        if (remoteOnly) {
            filteredJobs = filteredJobs.filter(job => job.is_remote === true);
        }
        
        // Sort by posted date (most recent first)
        filteredJobs.sort((a, b) => {
            const dateA = new Date(a.posted_date);
            const dateB = new Date(b.posted_date);
            return dateB - dateA;
        });
        
        // Apply limit
        const limitedJobs = filteredJobs.slice(0, limit);
        
        // Build response
        const responseData = {
            success: true,
            query: {
                searchQuery,
                location,
                remoteOnly,
                limit,
                sources: sources
            },
            results: {
                total: limitedJobs.length,
                totalBeforeFilters: allJobs.length,
                totalAvailable: filteredJobs.length,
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
        const command = new GetObjectCommand({
            Bucket: S3_BUCKET_NAME,
            Key: `wiremock-data/${fileName}`
        });
        
        const response = await s3Client.send(command);
        const data = await response.Body.transformToString();
        return JSON.parse(data);
    } catch (error) {
        console.error(`Error reading ${fileName} from S3:`, error);
        throw new Error(`Failed to load mock data: ${fileName}`);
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
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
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

async function fetchInternshipsData(config, filters) {
    if (config.useMock) {
        console.log('Fetching Internships data from S3 mock');
        const mockData = await readMockDataFromS3('internships-api-data.json');
        return mockData.results.map(transformInternshipsJob);
    } else {
        console.log('Fetching Internships data from real API');
        // TODO: Implement real API call
        // const url = `${config.endpoint}?...`;
        // const data = await makeHttpRequest(url, { headers: { 'Authorization': `Bearer ${config.apiKey}` }});
        // return data.results.map(transformInternshipsJob);
        throw new Error('Real Internships API not implemented yet');
    }
}

async function fetchJSearchData(config, filters) {
    if (config.useMock) {
        console.log('Fetching JSearch data from S3 mock');
        const mockData = await readMockDataFromS3('jsearch-api-data.json');
        return mockData.data.map(transformJSearchJob);
    } else {
        console.log('Fetching JSearch data from real API');
        // TODO: Implement real API call
        // const url = `${config.endpoint}?query=${filters.searchQuery}&location=${filters.location}`;
        // const data = await makeHttpRequest(url, { headers: { 'X-RapidAPI-Key': config.apiKey }});
        // return data.data.map(transformJSearchJob);
        throw new Error('Real JSearch API not implemented yet');
    }
}

async function fetchReedData(config, filters) {
    if (config.useMock) {
        console.log('Fetching Reed data from S3 mock');
        const mockData = await readMockDataFromS3('reed-api-data.json');
        return mockData.results.map(transformReedJob);
    } else {
        console.log('Fetching Reed data from real API');
        // TODO: Implement real API call
        // const url = `${config.endpoint}?keywords=${filters.searchQuery}&locationName=${filters.location}`;
        // const data = await makeHttpRequest(url, { headers: { 'Authorization': `Basic ${Buffer.from(config.apiKey + ':').toString('base64')}` }});
        // return data.results.map(transformReedJob);
        throw new Error('Real Reed API not implemented yet');
    }
}

async function fetchAdzunaData(config, filters) {
    if (config.useMock) {
        console.log('Fetching Adzuna data from S3 mock');
        const mockData = await readMockDataFromS3('adzuna-api-data.json');
        return mockData.results.map(transformAdzunaJob);
    } else {
        console.log('Fetching Adzuna data from real API');
        // TODO: Implement real API call
        // const url = `${config.endpoint}?app_id=${config.appId}&app_key=${config.apiKey}&what=${filters.searchQuery}&where=${filters.location}`;
        // const data = await makeHttpRequest(url);
        // return data.results.map(transformAdzunaJob);
        throw new Error('Real Adzuna API not implemented yet');
    }
}

async function fetchLinkedInData(config, filters) {
    if (config.useMock) {
        console.log('Fetching LinkedIn data from S3 mock');
        const mockData = await readMockDataFromS3('linkedin-api-data.json');
        return mockData.data.map(transformLinkedInJob);
    } else {
        console.log('Fetching LinkedIn data from real API');
        // TODO: Implement real API call
        // const url = `${config.endpoint}?...`;
        // const data = await makeHttpRequest(url, { headers: { 'X-RapidAPI-Key': config.apiKey }});
        // return data.data.map(transformLinkedInJob);
        throw new Error('Real LinkedIn API not implemented yet');
    }
}

// =============================================================================
// DATA TRANSFORMATION FUNCTIONS TO UNIFIED FORMAT
// =============================================================================

function transformInternshipsJob(job) {
    return {
        jobId: `int_${job.jobId}`,
        title: job.title,
        company: job.company,
        location: {
            display: job.location,
            city: job.location.split(',')[0]?.trim(),
            state: job.location.split(',')[1]?.trim(),
            country: 'UK',
            coordinates: { lat: null, lng: null }
        },
        description: job.description,
        salary: {
            min: extractSalaryNumber(job.salary, 'min'),
            max: extractSalaryNumber(job.salary, 'max'),
            currency: 'GBP',
            period: 'hourly',
            display: job.salary
        },
        employment_type: 'internship',
        posted_date: job.datePosted + 'T00:00:00Z',
        expiration_date: job.expirationDate + 'T23:59:59Z',
        apply_url: job.url,
        is_remote: job.isRemote,
        requirements: job.requirements ? [job.requirements] : [],
        benefits: [],
        category: job.category,
        source: 'internships-api'
    };
}

function transformJSearchJob(job) {
    return {
        jobId: `js_${job.job_id}`,
        title: job.job_title,
        company: job.employer_name,
        location: {
            display: job.job_city ? `${job.job_city}, ${job.job_state || job.job_country}` : 'Remote',
            city: job.job_city,
            state: job.job_state,
            country: job.job_country,
            coordinates: { 
                lat: job.job_latitude, 
                lng: job.job_longitude 
            }
        },
        description: job.job_description,
        salary: {
            min: job.job_min_salary,
            max: job.job_max_salary,
            currency: job.job_salary_currency || 'GBP',
            period: job.job_salary_period?.toLowerCase() || 'hour',
            display: job.job_min_salary && job.job_max_salary ? 
                `£${job.job_min_salary}-${job.job_max_salary}/${job.job_salary_period?.toLowerCase() || 'hour'}` : null
        },
        employment_type: 'internship',
        posted_date: job.job_posted_at_datetime_utc,
        expiration_date: job.job_offer_expiration_datetime_utc,
        apply_url: job.job_apply_link,
        is_remote: job.job_is_remote,
        requirements: job.job_required_skills || [],
        benefits: job.job_benefits || [],
        category: 'General',
        source: 'jsearch-api'
    };
}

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

function transformLinkedInJob(job) {
    return {
        jobId: `linkedin_${job.job_id}`,
        title: job.job_title,
        company: job.company_name,
        location: {
            display: job.job_location,
            city: job.job_location.split(',')[0]?.trim(),
            state: job.job_location.split(',')[1]?.trim(),
            country: 'UK',
            coordinates: { lat: null, lng: null }
        },
        description: job.job_description,
        salary: {
            min: job.salary_min,
            max: job.salary_max,
            currency: job.salary_currency,
            period: 'hourly',
            display: job.salary_min && job.salary_max ? 
                `£${job.salary_min}-${job.salary_max}/hour` : null
        },
        employment_type: 'internship',
        posted_date: job.job_posted_date + 'T00:00:00Z',
        expiration_date: null,
        apply_url: job.job_apply_link,
        is_remote: false,
        requirements: [],
        benefits: [],
        category: 'General',
        source: 'linkedin-api'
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