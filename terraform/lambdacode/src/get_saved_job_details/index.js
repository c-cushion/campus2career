const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, GetCommand } = require('@aws-sdk/lib-dynamodb');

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
        
        // Get jobId from query parameters
        const jobId = event.queryStringParameters?.jobId;
        
        if (!jobId) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Missing jobId parameter' 
                })
            };
        }
        
        console.log(`Fetching job details for jobId: ${jobId}, userId: ${userId}`);
        
        // Get job details from DynamoDB
        const command = new GetCommand({
            TableName: process.env.SAVED_JOBS_TABLE_NAME,
            Key: {
                userId,
                jobId
            }
        });
        
        const result = await dynamoDB.send(command);
        
        if (!result.Item) {
            console.log('Job not found');
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ 
                    error: 'Job not found',
                    jobId 
                })
            };
        }
        
        // Format the response with all details
        const jobDetails = {
            jobId: result.Item.jobId,
            savedAt: result.Item.savedAt,
            lastScored: result.Item.lastScored,
            notes: result.Item.notes || '',
            applicationStatus: result.Item.applicationStatus || 'saved',
            applicationDate: result.Item.applicationDate || null,
            
            // Job information
            job: {
                title: result.Item.jobDetails?.title || '',
                company: result.Item.jobDetails?.company || '',
                location: result.Item.jobDetails?.location || '',
                description: result.Item.jobDetails?.description || '',
                requirements: result.Item.jobDetails?.requirements || '',
                url: result.Item.jobDetails?.url || '',
                source: result.Item.jobDetails?.source || '',
                salary: result.Item.jobDetails?.salary || '',
                jobType: result.Item.jobDetails?.jobType || '',
                experienceLevel: result.Item.jobDetails?.experienceLevel || '',
                skills: result.Item.jobDetails?.skills || []
            },
            
            // Score information
            score: {
                overall: result.Item.score || 0,
                details: result.Item.scoreDetails || {},
                lastUpdated: result.Item.lastScored || null
            }
        };
        
        // Add score breakdown if available
        if (result.Item.scoreDetails) {
            jobDetails.scoreBreakdown = {
                skillsMatch: result.Item.scoreDetails.skillsMatch || 0,
                experienceMatch: result.Item.scoreDetails.experienceMatch || 0,
                educationMatch: result.Item.scoreDetails.educationMatch || 0,
                keywordMatch: result.Item.scoreDetails.keywordMatch || 0,
                overallFit: result.Item.scoreDetails.overallFit || 0
            };
            
            // Add insights if available
            if (result.Item.scoreDetails.insights) {
                jobDetails.insights = {
                    strengths: result.Item.scoreDetails.insights.strengths || [],
                    improvements: result.Item.scoreDetails.insights.improvements || [],
                    recommendation: result.Item.scoreDetails.insights.recommendation || '',
                    matchedSkills: result.Item.scoreDetails.insights.matchedSkills || [],
                    missingSkills: result.Item.scoreDetails.insights.missingSkills || []
                };
            }
        }
        
        console.log('Job details retrieved successfully');
        
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify(jobDetails)
        };
        
    } catch (error) {
        console.error('Error fetching job details:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to fetch job details',
                details: error.message 
            })
        };
    }
};