// lambdacode/src/score_cv_job/index.js
const AWS = require('aws-sdk');
const dynamoDB = new AWS.DynamoDB.DocumentClient();
const secretsManager = new AWS.SecretsManager();

// Function to get OpenAI API key from Secrets Manager
async function getOpenAIKey() {
    try {
        const secret = await secretsManager.getSecretValue({ 
            SecretId: process.env.CHATGPT_SECRET_NAME 
        }).promise();
        
        if ('SecretString' in secret) {
            const secretObj = JSON.parse(secret.SecretString);
            return secretObj.apiKey || secretObj.OPENAI_API_KEY || secretObj.chatgpt_api_key;
        }
    } catch (error) {
        console.error('Error fetching secret:', error);
        throw error;
    }
}

// Function to calculate keyword matches
function calculateKeywordMatch(cvText, jobText) {
    // Extract important keywords from job description
    const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were']);
    
    const extractKeywords = (text) => {
        return text.toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .split(/\s+/)
            .filter(word => word.length > 3 && !stopWords.has(word));
    };
    
    const cvKeywords = new Set(extractKeywords(cvText));
    const jobKeywords = extractKeywords(jobText);
    
    let matchCount = 0;
    jobKeywords.forEach(keyword => {
        if (cvKeywords.has(keyword)) {
            matchCount++;
        }
    });
    
    return jobKeywords.length > 0 ? Math.min(100, (matchCount / jobKeywords.length) * 200) : 0;
}

// Function to calculate skills match
function calculateSkillsMatch(cvData, jobDetails) {
    if (!jobDetails.skills || jobDetails.skills.length === 0) {
        return 50; // Default score if no skills specified
    }
    
    const cvText = JSON.stringify(cvData).toLowerCase();
    const requiredSkills = jobDetails.skills.map(s => s.toLowerCase());
    
    let matchedSkills = 0;
    requiredSkills.forEach(skill => {
        if (cvText.includes(skill)) {
            matchedSkills++;
        }
    });
    
    return (matchedSkills / requiredSkills.length) * 100;
}

// Main scoring function
async function calculateScore(cvData, jobDetails) {
    const scoreDetails = {
        skillsMatch: 0,
        experienceMatch: 0,
        educationMatch: 0,
        keywordMatch: 0,
        overallFit: 0,
        insights: {
            strengths: [],
            improvements: [],
            recommendation: '',
            matchedSkills: [],
            missingSkills: []
        }
    };
    
    // Prepare text for analysis
    const cvText = JSON.stringify(cvData).toLowerCase();
    const jobText = JSON.stringify(jobDetails).toLowerCase();
    
    // Calculate keyword match
    scoreDetails.keywordMatch = calculateKeywordMatch(cvText, jobText);
    
    // Calculate skills match
    scoreDetails.skillsMatch = calculateSkillsMatch(cvData, jobDetails);
    
    // Experience matching (simplified heuristic)
    const experienceKeywords = ['years', 'experience', 'senior', 'junior', 'mid-level', 'entry'];
    let expMatch = 0;
    experienceKeywords.forEach(keyword => {
        if (cvText.includes(keyword) && jobText.includes(keyword)) {
            expMatch += 15;
        }
    });
    scoreDetails.experienceMatch = Math.min(100, expMatch + 40); // Base score + matches
    
    // Education matching
    const educationKeywords = ['bachelor', 'master', 'phd', 'degree', 'university', 'college'];
    let eduMatch = 0;
    educationKeywords.forEach(keyword => {
        if (cvText.includes(keyword) && jobText.includes(keyword)) {
            eduMatch += 20;
        }
    });
    scoreDetails.educationMatch = Math.min(100, eduMatch + 30); // Base score + matches
    
    // Calculate overall score (weighted average)
    scoreDetails.overallFit = Math.round(
        (scoreDetails.skillsMatch * 0.35) +
        (scoreDetails.experienceMatch * 0.25) +
        (scoreDetails.educationMatch * 0.15) +
        (scoreDetails.keywordMatch * 0.25)
    );
    
    // Generate insights based on score
    if (scoreDetails.overallFit >= 80) {
        scoreDetails.insights.recommendation = 'Excellent match! You should definitely apply.';
        scoreDetails.insights.strengths.push('Strong alignment with job requirements');
        scoreDetails.insights.strengths.push('Your skills closely match what they\'re looking for');
    } else if (scoreDetails.overallFit >= 60) {
        scoreDetails.insights.recommendation = 'Good match. Consider tailoring your application.';
        scoreDetails.insights.strengths.push('Several relevant skills and experiences');
        scoreDetails.insights.improvements.push('Highlight relevant skills more prominently');
    } else if (scoreDetails.overallFit >= 40) {
        scoreDetails.insights.recommendation = 'Moderate match. Focus on transferable skills.';
        scoreDetails.insights.improvements.push('Gain more experience in key areas');
        scoreDetails.insights.improvements.push('Consider additional training or certifications');
    } else {
        scoreDetails.insights.recommendation = 'Low match. Consider if this role aligns with your career goals.';
        scoreDetails.insights.improvements.push('Significant skill gaps need to be addressed');
        scoreDetails.insights.improvements.push('Look for more junior positions or training opportunities');
    }
    
    // Identify matched and missing skills
    if (jobDetails.skills && jobDetails.skills.length > 0) {
        jobDetails.skills.forEach(skill => {
            if (cvText.includes(skill.toLowerCase())) {
                scoreDetails.insights.matchedSkills.push(skill);
            } else {
                scoreDetails.insights.missingSkills.push(skill);
            }
        });
    }
    
    return { 
        score: scoreDetails.overallFit, 
        scoreDetails 
    };
}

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
        const { jobId, cvId, forceRescore } = body;
        
        if (!jobId) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing jobId' })
            };
        }
        
        // Get job details from saved jobs table
        const jobParams = {
            TableName: process.env.SAVED_JOBS_TABLE_NAME,
            Key: { userId, jobId }
        };
        
        const jobResult = await dynamoDB.get(jobParams).promise();
        
        if (!jobResult.Item) {
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ error: 'Job not found' })
            };
        }
        
        // Check if already scored recently (within last hour) unless forced
        if (!forceRescore && jobResult.Item.lastScored) {
            const lastScoredTime = new Date(jobResult.Item.lastScored).getTime();
            const oneHourAgo = Date.now() - (60 * 60 * 1000);
            
            if (lastScoredTime > oneHourAgo) {
                console.log('Returning cached score');
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({
                        message: 'Using cached score (less than 1 hour old)',
                        jobId,
                        score: jobResult.Item.score,
                        scoreDetails: jobResult.Item.scoreDetails,
                        lastScored: jobResult.Item.lastScored,
                        cached: true
                    })
                };
            }
        }
        
        // Get CV data if available
        let cvData = {};
        if (process.env.CV_TABLE_NAME) {
            try {
                // Try to get the most recent CV for the user
                const cvParams = {
                    TableName: process.env.CV_TABLE_NAME,
                    KeyConditionExpression: 'userId = :userId',
                    ExpressionAttributeValues: {
                        ':userId': userId
                    },
                    ScanIndexForward: false,  // Sort descending by timestamp
                    Limit: 1
                };
                
                const cvResult = await dynamoDB.query(cvParams).promise();
                if (cvResult.Items && cvResult.Items.length > 0) {
                    cvData = cvResult.Items[0];
                    console.log('CV data found for user');
                }
            } catch (error) {
                console.log('Could not fetch CV data:', error);
                // Continue with empty CV data
            }
        }
        
        // Calculate score
        console.log('Calculating score...');
        const { score, scoreDetails } = await calculateScore(
            cvData, 
            jobResult.Item.jobDetails
        );
        
        // Update the saved job with score
        const updateParams = {
            TableName: process.env.SAVED_JOBS_TABLE_NAME,
            Key: { userId, jobId },
            UpdateExpression: 'SET score = :score, scoreDetails = :details, lastScored = :timestamp',
            ExpressionAttributeValues: {
                ':score': score,
                ':details': scoreDetails,
                ':timestamp': new Date().toISOString()
            },
            ReturnValues: 'ALL_NEW'
        };
        
        const updateResult = await dynamoDB.update(updateParams).promise();
        
        console.log('Score calculated and saved:', score);
        
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                message: 'CV scored successfully',
                jobId,
                score,
                scoreDetails,
                lastScored: updateResult.Attributes.lastScored,
                cached: false
            })
        };
        
    } catch (error) {
        console.error('Error scoring CV:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to score CV',
                details: error.message 
            })
        };
    }
};