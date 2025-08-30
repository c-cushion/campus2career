const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, DeleteCommand, GetCommand } = require('@aws-sdk/lib-dynamodb');

const client = new DynamoDBClient({});
const dynamoDB = DynamoDBDocumentClient.from(client);

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS,DELETE'
    };

    try {
        console.log('Event received:', JSON.stringify(event, null, 2));
        
        // Get user ID from Cognito authorizer
        const userId = event.requestContext.authorizer.claims.sub;
        
        // Get jobId from query parameters or body
        let jobId;
        
        if (event.httpMethod === 'DELETE' || event.httpMethod === 'GET') {
            // Get from query parameters
            jobId = event.queryStringParameters?.jobId;
        } else if (event.httpMethod === 'POST') {
            // Get from body
            const body = JSON.parse(event.body);
            jobId = body.jobId;
        }
        
        // Validate jobId
        if (!jobId) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Missing jobId parameter' 
                })
            };
        }
        
        console.log(`Deleting job ${jobId} for user ${userId}`);
        
        // Check if job exists before deleting
        const checkCommand = new GetCommand({
            TableName: process.env.SAVED_JOBS_TABLE_NAME,
            Key: {
                userId,
                jobId
            }
        });
        
        const existingJob = await dynamoDB.send(checkCommand);
        
        if (!existingJob.Item) {
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ 
                    error: 'Job not found',
                    jobId 
                })
            };
        }
        
        // Delete from DynamoDB
        const deleteCommand = new DeleteCommand({
            TableName: process.env.SAVED_JOBS_TABLE_NAME,
            Key: {
                userId,
                jobId
            },
            ReturnValues: 'ALL_OLD'  // Return the deleted item
        });
        
        const deleteResult = await dynamoDB.send(deleteCommand);
        
        console.log('Job deleted successfully:', jobId);
        
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                message: 'Job deleted successfully',
                jobId,
                deletedJob: {
                    title: deleteResult.Attributes?.jobDetails?.title,
                    company: deleteResult.Attributes?.jobDetails?.company
                }
            })
        };
        
    } catch (error) {
        console.error('Error deleting job:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to delete job',
                details: error.message 
            })
        };
    }
};