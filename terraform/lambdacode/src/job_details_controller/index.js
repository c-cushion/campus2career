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
        const { jobId, source, redirectUrl, job } = body;  // Also extract 'job'
        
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
        
        // Validate Adzuna-specific requirements
        if (source === 'adzuna' && !redirectUrl) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({
                    success: false,
                    error: 'Missing redirectUrl for Adzuna job'
                })
            };
        }
        
        // Validate Adzuna job object
        if (source === 'adzuna' && !job) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({
                    success: false,
                    error: 'Missing job object for Adzuna'
                })
            };
        }
        
        // Determine which lambda to call
        const lambdaName = source === 'reed-api' 
            ? process.env.REED_LAMBDA_NAME 
            : process.env.ADZUNA_LAMBDA_NAME;
        
        console.log(`Invoking ${lambdaName} for job ${jobId}`);
        
        // Prepare payload based on source
        const payload = source === 'reed-api' 
            ? { jobId: jobId }
            : { 
                redirectUrl: redirectUrl,
                job: job  // Pass the job object to Adzuna Lambda
              };
        
        console.log(`Payload for ${source}:`, JSON.stringify(payload, null, 2));
        
        // Invoke the appropriate lambda
        const invokeParams = {
            FunctionName: lambdaName,
            InvocationType: 'RequestResponse',
            Payload: JSON.stringify(payload)
        };
        
        const invokeCommand = new InvokeCommand(invokeParams);
        const response = await lambdaClient.send(invokeCommand);
        
        // Parse the response from the fetcher lambda
        const responsePayload = JSON.parse(new TextDecoder().decode(response.Payload));
        
        console.log(`Response from ${lambdaName}:`, JSON.stringify(responsePayload, null, 2));
        
        // The fetcher lambdas already return a properly formatted response
        if (responsePayload.statusCode !== 200) {
            const errorBody = JSON.parse(responsePayload.body);
            throw new Error(errorBody.error || 'Failed to fetch job details');
        }
        
        // Parse the successful response body
        const jobData = JSON.parse(responsePayload.body);
        
        // Return the job details to frontend
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                job: jobData.job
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