const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, QueryCommand } = require('@aws-sdk/lib-dynamodb');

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
        
        console.log(`Fetching saved jobs for user ${userId}`);
        
        // Simple query using just the partition key (no index)
        const command = new QueryCommand({
            TableName: process.env.SAVED_JOBS_TABLE_NAME,
            KeyConditionExpression: 'userId = :userId',
            ExpressionAttributeValues: {
                ':userId': userId
            }
        });
        
        const result = await dynamoDB.send(command);
        console.log(`Query returned ${result.Items?.length || 0} items`);
        
        // If no jobs found, return empty array
        if (!result.Items || result.Items.length === 0) {
            console.log('No saved jobs found for user');
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    jobs: [],
                    count: 0,
                    hasMore: false,
                    message: 'No saved jobs found'
                })
            };
        }
        
        // Format the response
        const jobs = result.Items.map(item => ({
            jobId: item.jobId,
            title: item.jobDetails?.title || item.title || 'Untitled',
            company: item.jobDetails?.company || item.company || '',
            location: item.jobDetails?.location || item.location || '',
            jobType: item.jobDetails?.jobType || item.jobType || '',
            salary: item.jobDetails?.salary || item.salary || '',
            url: item.jobDetails?.url || item.url || '',  // Include the URL
            description: item.jobDetails?.description || '',
            requirements: item.jobDetails?.requirements || [],
            source: item.jobDetails?.source || 'Saved',
            score: item.score || 0,
            scoreDetails: item.scoreDetails || null,
            savedAt: item.savedAt || item.applicationDate,
            jobDetails: item.jobDetails  // Include the whole jobDetails object
        }));
        
        console.log(`Returning ${jobs.length} jobs for user`);
        
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                jobs,
                count: jobs.length,
                hasMore: false
            })
        };
        
    } catch (error) {
        console.error('Error fetching saved jobs:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to fetch saved jobs',
                details: error.message 
            })
        };
    }
};