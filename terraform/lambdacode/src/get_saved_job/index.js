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
        
        // Get parameters from query string
        const limit = parseInt(event.queryStringParameters?.limit || process.env.MAX_JOBS_LIMIT || '5');
        const sortBy = event.queryStringParameters?.sortBy || 'score';
        const includeUnscored = event.queryStringParameters?.includeUnscored === 'true';
        
        console.log(`Fetching saved jobs for user ${userId}, limit: ${limit}, sortBy: ${sortBy}`);
        
        let result;
        
        if (sortBy === 'score') {
            // Query using the UserScoreIndex
            const command = new QueryCommand({
                TableName: process.env.SAVED_JOBS_TABLE_NAME,
                IndexName: 'UserScoreIndex',
                KeyConditionExpression: 'userId = :userId',
                ExpressionAttributeValues: {
                    ':userId': userId
                },
                ScanIndexForward: false,  // Sort descending
                Limit: limit * 2  // Get more to filter if needed
            });
            
            result = await dynamoDB.send(command);
            
            // Filter out unscored jobs if not including them
            if (!includeUnscored) {
                result.Items = result.Items.filter(item => item.score > 0);
            }
            
            // Limit the results
            result.Items = result.Items.slice(0, limit);
            
        } else {
            // Query using the UserDateIndex
            const command = new QueryCommand({
                TableName: process.env.SAVED_JOBS_TABLE_NAME,
                IndexName: 'UserDateIndex',
                KeyConditionExpression: 'userId = :userId',
                ExpressionAttributeValues: {
                    ':userId': userId
                },
                ScanIndexForward: false,  // Sort descending
                Limit: limit
            });
            
            result = await dynamoDB.send(command);
        }
        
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
            title: item.jobDetails?.title || 'Untitled',
            company: item.jobDetails?.company || '',
            location: item.jobDetails?.location || '',
            jobType: item.jobDetails?.jobType || '',
            salary: item.jobDetails?.salary || '',
            score: item.score || 0,
            savedAt: item.savedAt,
            lastScored: item.lastScored || null,
            applicationStatus: item.applicationStatus || 'saved',
            applicationDate: item.applicationDate || null,
            scoreHighlights: {
                overallFit: item.scoreDetails?.overallFit || 0,
                recommendation: item.scoreDetails?.insights?.recommendation || '',
                topStrength: item.scoreDetails?.insights?.strengths?.[0] || ''
            }
        }));
        
        // Calculate statistics
        const stats = {
            totalSaved: jobs.length,
            scoredJobs: jobs.filter(j => j.score > 0).length,
            averageScore: jobs.filter(j => j.score > 0).reduce((sum, j) => sum + j.score, 0) / 
                         (jobs.filter(j => j.score > 0).length || 1),
            appliedJobs: jobs.filter(j => j.applicationStatus === 'applied').length
        };
        
        console.log(`Returning ${jobs.length} jobs for user`);
        
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                jobs,
                count: jobs.length,
                hasMore: result.LastEvaluatedKey ? true : false,
                stats,
                sortedBy: sortBy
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