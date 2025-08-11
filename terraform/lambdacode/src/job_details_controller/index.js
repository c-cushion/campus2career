// job_details_controller/index.js
const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');

const lambdaClient = new LambdaClient({});

exports.handler = async (event) => {
    console.log('Job Details Controller - Event:', JSON.stringify(event, null, 2));
    
    const headers = {
        'Access-Control-Allow-Origin': 'http://localhost:3000',
        'Access-Control-Allow-Headers': 'Content-Type,Authorization',
        'Access-Control-Allow-Methods': 'POST,OPTIONS'
    };
    
    try {
        // Parse the request body from frontend
        const body = JSON.parse(event.body);
        const { jobId, source } = body;
        
        if (!jobId || !source) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({
                    success: false,
                    error: 'Missing jobId or source'
                })
            };
        }
        
        // Determine which lambda to call
        const lambdaName = source === 'reed' 
            ? process.env.REED_LAMBDA_NAME 
            : process.env.ADZUNA_LAMBDA_NAME;
        
        console.log(`Invoking ${lambdaName} for job ${jobId}`);
        
        // Invoke the appropriate fetcher lambda
        const invokeParams = {
            FunctionName: lambdaName,
            InvocationType: 'RequestResponse',
            Payload: JSON.stringify({
                jobId: jobId,
                // Pass any other needed data
                originalUrl: body.redirectUrl // for Adzuna
            })
        };
        
        const invokeCommand = new InvokeCommand(invokeParams);
        const response = await lambdaClient.send(invokeCommand);
        
        // Parse the response from the fetcher lambda
        const responsePayload = JSON.parse(new TextDecoder().decode(response.Payload));
        
        if (responsePayload.statusCode !== 200) {
            throw new Error(responsePayload.body || 'Failed to fetch job details');
        }
        
        const jobDetails = JSON.parse(responsePayload.body);
        
        // Now you have the full job details, you can:
        // 1. Return them to frontend, or
        // 2. Call ChatGPT lambda here if needed
        
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                job: jobDetails
            })
        };
        
    } catch (error) {
        console.error('Error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};