// lambdacode/src/save_job/index.js
const AWS = require('aws-sdk');
const dynamoDB = new AWS.DynamoDB.DocumentClient();

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
    };

    try {
        console.log('Event received:', JSON.stringify(event, null, 2));
        
        // Get user ID from Cognito authorizer
        const userId = event.requestContext.authorizer.claims.sub;
        
        // Parse request body
        const body = JSON.parse(event.body);
        const { 
            jobId, 
            jobTitle, 
            company, 
            location, 
            description, 
            requirements, 
            url, 
            source,
            salary,
            jobType,
            experienceLevel,
            skills 
        } = body;
        
        // Validate required fields
        if (!jobId || !jobTitle) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Missing required fields: jobId and jobTitle are required' 
                })
            };
        }
        
        // Check if job already exists for this user
        const checkParams = {
            TableName: process.env.SAVED_JOBS_TABLE_NAME,
            Key: {
                userId,
                jobId
            }
        };
        
        const existingJob = await dynamoDB.get(checkParams).promise();
        
        // Prepare item for DynamoDB
        const item = {
            userId,
            jobId,
            savedAt: new Date().toISOString(),
            jobDetails: {
                title: jobTitle,
                company: company || '',
                location: location || '',
                description: description || '',
                requirements: requirements || '',
                url: url || '',
                source: source || '',
                salary: salary || '',
                jobType: jobType || '',
                experienceLevel: experienceLevel || '',
                skills: skills || []
            },
            score: 0,  // Initial score
            scoreDetails: {},
            lastScored: null,
            notes: '',  // User can add notes later
            applicationStatus: 'saved',  // saved, applied, interviewing, rejected, offer
            applicationDate: null
        };
        
        // If job exists, preserve certain fields
        if (existingJob.Item) {
            item.score = existingJob.Item.score || 0;
            item.scoreDetails = existingJob.Item.scoreDetails || {};
            item.lastScored = existingJob.Item.lastScored || null;
            item.notes = existingJob.Item.notes || '';
            item.applicationStatus = existingJob.Item.applicationStatus || 'saved';
            item.applicationDate = existingJob.Item.applicationDate || null;
        }
        
        // Save to DynamoDB
        const params = {
            TableName: process.env.SAVED_JOBS_TABLE_NAME,
            Item: item
        };
        
        await dynamoDB.put(params).promise();
        
        console.log('Job saved successfully:', jobId);
        
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                message: existingJob.Item ? 'Job updated successfully' : 'Job saved successfully',
                jobId,
                savedAt: item.savedAt,
                isUpdate: !!existingJob.Item
            })
        };
        
    } catch (error) {
        console.error('Error saving job:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to save job',
                details: error.message 
            })
        };
    }
};