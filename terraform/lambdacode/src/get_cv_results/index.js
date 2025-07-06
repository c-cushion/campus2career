// lambdacode/src/get_cv_results/index.js - Get CV analysis results from DynamoDB

const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, ScanCommand } = require('@aws-sdk/lib-dynamodb');

// Initialize DynamoDB client
const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);

// Get table name from environment variable
const TABLE_NAME = process.env.CV_ANALYSIS_TABLE_NAME;

exports.handler = async (event) => {
    console.log('Get CV Results - Event:', JSON.stringify(event, null, 2));
    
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
        // Check if table name is configured
        if (!TABLE_NAME) {
            throw new Error('CV_ANALYSIS_TABLE_NAME environment variable not set');
        }
        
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
        
        console.log(`Fetching CV results for user: ${userId} (${userEmail})`);
        
        // Parse query parameters
        const queryParams = event.queryStringParameters || {};
        const fileName = queryParams.fileName;
        const latest = queryParams.latest === 'true';
        const limit = parseInt(queryParams.limit) || 10;
        
        console.log('Query params:', { fileName, latest, limit });
        
        // Build DynamoDB scan (since cognitoUserId is not the partition key)
        let params = {
            TableName: TABLE_NAME,
            FilterExpression: 'cognitoUserId = :cognitoUserId',
            ExpressionAttributeValues: {
                ':cognitoUserId': userId
            }
            // Remove the Limit here - we'll apply it after sorting
        };

        // If fileName is specified, add it to the filter
        if (fileName) {
            params.FilterExpression += ' AND fileName = :fileName';
            params.ExpressionAttributeValues[':fileName'] = fileName;
           
        }
        
        console.log('DynamoDB query params:', JSON.stringify(params, null, 2));
        
        // Execute query
        const result = await docClient.send(new ScanCommand(params));
        
        console.log(`Query returned ${result.Count} items out of ${result.ScannedCount} scanned`);
        
        // Format results and sort by timestamp (most recent first)
        let items = result.Items || [];

        // Sort by timestamp descending (most recent first)
        items.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

        // If we're filtering by fileName and not getting latest, apply the limit after filtering
        if (fileName && !latest && items.length > limit) {
            items = items.slice(0, limit);
        }
        
        // Format the response
        const formattedResults = items.map(item => ({
            analysisId: item.analysisId,
            fileName: item.fileName,
            score: item.score,
            timestamp: item.timestamp,
            createdAt: item.createdAt,
            // Include feedback sections
            feedback: {
                structure: item.structureFeedback,
                content: item.contentFeedback,
                keywords: item.keywordsFeedback
            },
            // Optionally include full analysis
            fullAnalysis: queryParams.includeFull === 'true' ? item.fullAnalysis : undefined
        }));
        
        // Build response
        const responseData = {
            success: true,
            count: formattedResults.length,
            hasMore: !!result.LastEvaluatedKey,
            filters: {
                fileName: fileName || 'all',
                latest: latest
            },
            results: latest && formattedResults.length > 0 ? formattedResults[0] : formattedResults.slice(0, limit)
        };
        
        // Add summary statistics if requested
        if (queryParams.includeStats === 'true' && formattedResults.length > 0) {
            const scores = formattedResults.map(r => r.score).filter(s => s !== undefined);
            responseData.stats = {
                averageScore: scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
                highestScore: scores.length > 0 ? Math.max(...scores) : 0,
                lowestScore: scores.length > 0 ? Math.min(...scores) : 0,
                totalAnalyses: formattedResults.length
            };
        }
        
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