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
        console.log('User ID:', userId);
        
        // Query cv-analysis-results table for top 5 scored items
        const cvAnalysisPromise = queryCVAnalysisResults(userId);
        
        // Query saved jobs table for total count
        const savedJobsPromise = querySavedJobsCount(userId);
        
        // Execute both queries in parallel
        const [cvAnalysisData, savedJobsCount] = await Promise.all([
            cvAnalysisPromise,
            savedJobsPromise
        ]);
        
        // Prepare response
        const response = {
            userId,
            timestamp: new Date().toISOString(),
            cvAnalysis: {
                topScored: cvAnalysisData.items,
                count: cvAnalysisData.count
            },
            savedJobs: {
                totalCount: savedJobsCount
            }
        };
        
        console.log('Response data:', JSON.stringify(response, null, 2));
        
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify(response)
        };
        
    } catch (error) {
        console.error('Error fetching user stats:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to fetch user statistics',
                details: error.message 
            })
        };
    }
};

async function queryCVAnalysisResults(userId) {
    try {
        // Query using the GSI on cognitoUserId field
        const queryCommand = new QueryCommand({
            TableName: process.env.CV_ANALYSIS_TABLE_NAME,
            IndexName: 'cognitoUserId-index',  // Use the GSI
            KeyConditionExpression: 'cognitoUserId = :cognitoUserId',
            ExpressionAttributeValues: {
                ':cognitoUserId': userId  // This is the Cognito User Pool sub
            },
            ConsistentRead: false  // GSIs don't support consistent reads
        });
        
        const result = await dynamoDB.send(queryCommand);
        console.log(`Found ${result.Items?.length || 0} CV analysis records for user`);
        
        // Sort by score field in descending order and take top 5
        const sortedItems = (result.Items || [])
            .filter(item => item.score && item.score > 0)  // Only include items with a score > 0
            .map(item => {
                console.log(`Processing item ${item.analysisId}: score = ${item.score}`);
                
                // Parse keywordsFeedback and structureFeedback if they exist
                let keywords = [];
                let structure = {};
                
                try {
                    if (item.keywordsFeedback) {
                        keywords = typeof item.keywordsFeedback === 'string' 
                            ? JSON.parse(item.keywordsFeedback) 
                            : item.keywordsFeedback;
                    }
                } catch (e) {
                    console.log('Could not parse keywordsFeedback');
                }
                
                try {
                    if (item.structureFeedback) {
                        structure = typeof item.structureFeedback === 'string' 
                            ? JSON.parse(item.structureFeedback) 
                            : item.structureFeedback;
                    }
                } catch (e) {
                    console.log('Could not parse structureFeedback');
                }
                
                return {
                    analysisId: item.analysisId,
                    userId: item.userId,
                    cognitoUserId: item.cognitoUserId,
                    fileName: item.fileName || 'Unknown',
                    score: item.score,  // Use the score field directly
                    createdAt: item.createdAt,
                    keywordsFeedback: keywords,
                    structureFeedback: structure,
                    contentFeedback: item.contentFeedback || ''
                };
            })
            .sort((a, b) => b.score - a.score)  // Sort by score descending
            .slice(0, 5);  // Take top 5
        
        console.log(`Returning ${sortedItems.length} top scored items out of ${result.Items?.length} total`);
        
        return {
            items: sortedItems,
            count: result.Items?.length || 0
        };
        
    } catch (error) {
        console.error('Error querying CV analysis results:', error);
        throw error;
    }
}

async function querySavedJobsCount(userId) {
    try {
        // Query all items for the user to get count
        const queryCommand = new QueryCommand({
            TableName: process.env.SAVED_JOBS_TABLE_NAME,
            KeyConditionExpression: 'userId = :userId',
            ExpressionAttributeValues: {
                ':userId': userId
            },
            // Only get minimal data since we just need count
            ProjectionExpression: 'userId, jobId',
            ConsistentRead: false
        });
        
        const result = await dynamoDB.send(queryCommand);
        const totalCount = result.Items?.length || 0;
        
        console.log(`Found ${totalCount} saved jobs for user`);
        return totalCount;
        
    } catch (error) {
        console.error('Error querying saved jobs:', error);
        throw error;
    }
}