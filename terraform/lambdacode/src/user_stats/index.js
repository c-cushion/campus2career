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
        
        // Query scored jobs table for top 5 scored items
        const scoredJobsPromise = queryScoredJobs(userId);
        
        // Query saved jobs table for total count
        const savedJobsPromise = querySavedJobsCount(userId);
        
        // Execute both queries in parallel
        const [scoredJobsData, savedJobsCount] = await Promise.all([
            scoredJobsPromise,
            savedJobsPromise
        ]);
        
        // Prepare response
        const response = {
            userId,
            timestamp: new Date().toISOString(),
            cvAnalysis: {
                topScored: scoredJobsData.items,
                count: scoredJobsData.count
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

async function queryScoredJobs(userId) {
    try {
        console.log(`Querying scored_jobs table: ${process.env.SCORED_TABLE_NAME}`);
        console.log(`Looking for cognitoUserId: ${userId}`);
        
        // Query using the cognitoUserId GSI instead of the primary key
        const queryCommand = new QueryCommand({
            TableName: process.env.SCORED_TABLE_NAME,
            IndexName: 'cognitoUserId-index',  // USE THE GSI!
            KeyConditionExpression: 'cognitoUserId = :cognitoUserId',  // Query by cognitoUserId
            ExpressionAttributeValues: {
                ':cognitoUserId': userId  // This is the Cognito User Pool sub
            },
            ConsistentRead: false  // GSIs don't support consistent reads
        });
        
        const result = await dynamoDB.send(queryCommand);
        console.log(`Found ${result.Items?.length || 0} scored job records for user`);
        
        // Sort by score field in descending order and take top 5
        const sortedItems = (result.Items || [])
            .filter(item => item.score && item.score > 0)  // Only include items with a score > 0
            .map(item => {
                console.log(`Processing job ${item.jobId}: score = ${item.score}, title = ${item.jobDetails?.title}`);
                console.log(`fullAnalysis field type: ${typeof item.fullAnalysis}`);
                
                // Extract job details
                const jobDetails = item.jobDetails || {};
                
                // Parse fullAnalysis if it exists and is a string
                let analysisData = {};
                if (item.fullAnalysis) {
                    try {
                        analysisData = typeof item.fullAnalysis === 'string' 
                            ? JSON.parse(item.fullAnalysis) 
                            : item.fullAnalysis;
                        console.log('Parsed fullAnalysis successfully:', analysisData);
                    } catch (e) {
                        console.log('Failed to parse fullAnalysis:', e);
                        analysisData = {};
                    }
                }
                
                // Also check scoreDetails as fallback
                const scoreDetailsData = item.scoreDetails || {};
                
                return {
                    // Job identification
                    jobId: item.jobId,
                    userId: item.userId,
                    cognitoUserId: item.cognitoUserId,
                    
                    // Job information from jobDetails - INCLUDING DESCRIPTION
                    jobTitle: jobDetails.title || 'Unknown Position',
                    company: jobDetails.company || 'Unknown Company',
                    location: jobDetails.location || 'Location not specified',
                    description: jobDetails.description || '',  // Job description
                    requirements: jobDetails.requirements || [],  // Job requirements
                    
                    // Score information with FULL ANALYSIS from fullAnalysis field
                    score: item.score,
                    scoreDetails: {
                        // Prioritize fullAnalysis data, fallback to scoreDetails
                        explanation: analysisData.explanation || 
                                   analysisData.compatibility_explanation || 
                                   scoreDetailsData.explanation || '',
                        keyMatches: analysisData.key_matches || 
                                  analysisData.keyMatches || 
                                  scoreDetailsData.keyMatches || 
                                  scoreDetailsData.key_matches || [],
                        missingSkills: analysisData.missing_skills || 
                                     analysisData.missingSkills || 
                                     scoreDetailsData.missingSkills || 
                                     scoreDetailsData.missing_skills || [],
                        recommendations: analysisData.recommendations || 
                                       scoreDetailsData.recommendations || [],
                        // Store the raw data for debugging
                        raw: analysisData
                    },
                    lastScored: item.lastScored,
                    
                    // Additional job details
                    jobType: jobDetails.jobType || '',
                    experienceLevel: jobDetails.experienceLevel || '',
                    salary: jobDetails.salary || '',
                    url: jobDetails.url || '',
                    industry: jobDetails.industry || jobDetails.category || '',
                    locationType: jobDetails.locationType || 'On-site',
                    
                    // Application tracking
                    applicationStatus: item.applicationStatus || 'saved',
                    applicationDate: item.applicationDate,
                    savedAt: item.savedAt,
                    
                    // CV information
                    cvFileName: item.cvFileName || '',
                    
                    // For display in UI
                    createdAt: item.savedAt || item.lastScored
                };
            })
            .filter(item => item.score > 0)  // Double-check to ensure no zero scores
            .sort((a, b) => b.score - a.score)  // Sort by score descending
            .slice(0, 5);  // Take top 5
        
        console.log(`Returning ${sortedItems.length} top scored jobs out of ${result.Items?.length} total`);
        
        return {
            items: sortedItems,
            count: (result.Items || []).filter(item => item.score && item.score > 0).length
        };
        
    } catch (error) {
        console.error('Error querying scored jobs:', error);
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