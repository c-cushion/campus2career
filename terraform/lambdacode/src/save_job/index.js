const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand, GetCommand } = require('@aws-sdk/lib-dynamodb');

const client = new DynamoDBClient({});
const dynamoDB = DynamoDBDocumentClient.from(client);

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
        const checkCommand = new GetCommand({
            TableName: process.env.SAVED_JOBS_TABLE_NAME,
            Key: {
                userId,
                jobId
            }
        });
        
        const existingJob = await dynamoDB.send(checkCommand);
        
        // Prepare item for DynamoDB
        // In your Lambda, update the item construction:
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
            score: body.score || 0,  // Use the score from request if provided
            scoreDetails: body.scoreDetails || {},  // Use scoreDetails from request if provided
            lastScored: body.score ? new Date().toISOString() : null,
            notes: '',
            applicationStatus: 'saved',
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
        const putCommand = new PutCommand({
            TableName: process.env.SAVED_JOBS_TABLE_NAME,
            Item: item
        });
        
        await dynamoDB.send(putCommand);
        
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