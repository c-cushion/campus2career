// reed_job_fetcher/index.js
const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');
const axios = require('axios');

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

exports.handler = async (event) => {
    console.log('Reed Job Fetcher - Event:', JSON.stringify(event, null, 2));
    
    try {
        // Extract jobId from the event (passed by controller)
        const { jobId } = event;
        
        if (!jobId) {
            return {
                statusCode: 400,
                body: JSON.stringify({
                    success: false,
                    error: 'Missing jobId'
                })
            };
        }
        
        // Remove 'reed_' prefix if present
        const actualJobId = jobId.replace('reed_', '');
        
        // Get Reed API key
        const reedSecret = await getSecretValue(process.env.REED_API_KEY);
        const apiKey = reedSecret.api_key;
        
        // Call Reed API for specific job
        const url = `${process.env.REED_API_ENDPOINT}/jobs/${actualJobId}`;
        const auth = Buffer.from(apiKey + ':').toString('base64');
        
        console.log(`Fetching job ${actualJobId} from Reed API`);
        
        const response = await axios.get(url, {
            headers: { 
                'Authorization': `Basic ${auth}`,
                'Content-Type': 'application/json'
            }
        });
        
        const job = response.data;
        
        // Transform to your standard format
        const transformedJob = {
            jobId: `reed_${job.jobId}`,
            title: job.jobTitle,
            company: job.employerName,
            location: job.locationName,
            description: job.jobDescription, // This is the FULL description
            fullDescription: job.jobDescription,
            salary: {
                min: job.minimumSalary,
                max: job.maximumSalary,
                currency: job.currency
            },
            employmentType: job.jobType,
            postedDate: job.date,
            expirationDate: job.expirationDate,
            applyUrl: job.jobUrl,
            source: 'reed',
            // Include all other fields you need
            employerWebsite: job.employerWebsite,
            applicationCount: job.applications
        };
        
        // Return the job details
        return {
            statusCode: 200,
            body: JSON.stringify({
                success: true,
                job: transformedJob
            })
        };
        
    } catch (error) {
        console.error('Error fetching Reed job:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};