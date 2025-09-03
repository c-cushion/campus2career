const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');
const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand } = require('@aws-sdk/lib-dynamodb');

const secretsClient = new SecretsManagerClient();
const s3Client = new S3Client();
const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);

const https = require('https');
const mammoth = require('mammoth');
const pdf = require('pdf-parse');

exports.handler = async (event) => {
  console.log('Starting Lambda function');
  
  // Get the environment variable
  const secretName = process.env.CHATGPT_SECRET_NAME || "not set";
  console.log('Secret name:', secretName);
  
  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Credentials': true
  };
  
  // Handle OPTIONS request for CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ message: 'CORS preflight successful' })
    };
  }
  
  // Extract claims from the authorizer context if they exist
  const claims = event.requestContext && event.requestContext.authorizer 
    ? event.requestContext.authorizer.claims 
    : null;
  
  let userData = '';
  let userId = null;
  if (claims) {
    userData = "User: " + (claims.email || claims.sub || 'authenticated user');
    userId = claims.sub;
  }
  
  let secretValue = "not retrieved";
  let apiKey = null;
  
  try {
    console.log('Attempting to retrieve secret');
    
    // Get the secret value using AWS SDK v3
    const command = new GetSecretValueCommand({
      SecretId: secretName,
    });
    
    const response = await secretsClient.send(command);
    
    // Parse the JSON string from the secret
    const secret = JSON.parse(response.SecretString);
    apiKey = secret.api_key;
    secretValue = "Retrieved successfully (value not shown)";
    console.log('Successfully retrieved secret');
    
  } catch (error) {
    secretValue = "Error: " + error.message;
    console.error('Error retrieving secret:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ 
        error: "Failed to retrieve API key",
        details: error.message
      })
    };
  }
  
  // For POST requests with file info to analyze
  if (event.httpMethod === 'POST' && apiKey) {
    try {
      // Parse the request body
      const body = JSON.parse(event.body || '{}');
      
      // Handle both old format (for backwards compatibility) and new S3 URI format
      let s3Key, bucketName, fileName;
      
      if (body.s3Uri) {
        // New format with S3 URI
        const s3Match = body.s3Uri.match(/^s3:\/\/([^\/]+)\/(.+)$/);
        if (!s3Match) {
          return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ 
              error: "Invalid S3 URI format" 
            })
          };
        }
        bucketName = body.bucketName || s3Match[1];
        s3Key = body.s3Key || s3Match[2];
        fileName = body.fileName || s3Key.split('/').pop();
        
        console.log('Using S3 URI format:', { bucket: bucketName, key: s3Key, fileName: fileName });
      } else if (body.fileName && body.bucketName && body.identityId) {
        // Old format - construct the key
        fileName = body.fileName;
        bucketName = body.bucketName;
        const userIdentityId = body.identityId;
        s3Key = `private/${userIdentityId}/${fileName}`;
        
        console.log('Using legacy format:', { bucket: bucketName, key: s3Key });
      } else {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ 
            error: "Missing required fields: either s3Uri or (fileName, bucketName, and identityId)" 
          })
        };
      }
      
      console.log('Attempting to read file from S3:', { bucket: bucketName, key: s3Key });
      
      // Read file from S3
      let cvContent = '';
      try {
        const getObjectCommand = new GetObjectCommand({
          Bucket: bucketName,
          Key: s3Key
        });
        
        const s3Response = await s3Client.send(getObjectCommand);
        
        // Convert the stream to buffer for mammoth and pdf-parse
        const streamToBuffer = (stream) => {
          return new Promise((resolve, reject) => {
            const chunks = [];
            stream.on('data', (chunk) => chunks.push(chunk));
            stream.on('end', () => resolve(Buffer.concat(chunks)));
            stream.on('error', reject);
          });
        };
        
        const fileBuffer = await streamToBuffer(s3Response.Body);
        console.log('Successfully read file from S3, size:', fileBuffer.length);
        
        // Parse different file types
        if (fileName.toLowerCase().endsWith('.pdf')) {
          try {
            const pdfData = await pdf(fileBuffer);
            cvContent = pdfData.text;
            console.log('Successfully extracted text from PDF, pages:', pdfData.numpages);
            console.log('PDF text length:', cvContent.length);
          } catch (pdfError) {
            console.error('Error parsing PDF:', pdfError);
            cvContent = `Unable to parse PDF document: ${pdfError.message}`;
          }
        } else if (fileName.toLowerCase().endsWith('.docx')) {
          try {
            const result = await mammoth.extractRawText({ buffer: fileBuffer });
            cvContent = result.value;
            console.log('Successfully extracted text from DOCX, length:', cvContent.length);
          } catch (mammothError) {
            console.error('Error parsing DOCX with mammoth:', mammothError);
            cvContent = `Unable to parse Word document: ${mammothError.message}`;
          }
        } else if (fileName.toLowerCase().endsWith('.doc')) {
          // Old .doc format - mammoth might handle some of these
          try {
            const result = await mammoth.extractRawText({ buffer: fileBuffer });
            cvContent = result.value;
            console.log('Successfully extracted text from DOC, length:', cvContent.length);
          } catch (docError) {
            console.error('Error parsing DOC:', docError);
            cvContent = `Unable to parse old Word document format (.doc). Please save as .docx format.`;
          }
        } else {
          // For other text files, convert buffer to string
          cvContent = fileBuffer.toString('utf-8');
        }
        
      } catch (s3Error) {
        console.error('Error reading from S3:', s3Error);
        return {
          statusCode: 500,
          headers,
          body: JSON.stringify({ 
            error: "Failed to read file from S3",
            details: s3Error.message,
            key: s3Key
          })
        };
      }
      
      // Extract custom prompt from request body if provided
      const customSystemPrompt = body.systemPrompt || null;
      const customUserPromptTemplate = body.userPromptTemplate || null;
      
      // Call ChatGPT API for CV analysis with optional custom prompt
      const analysisResult = await analyzeCVWithChatGPT(apiKey, cvContent, fileName, customSystemPrompt, customUserPromptTemplate);

      // Parse the compatibility result
      let compatibilityScore = 0;
      let scoreDetails = {};
      try {
        const parsed = JSON.parse(analysisResult);
        compatibilityScore = parsed.compatibility_score || 0;
        scoreDetails = {
          explanation: parsed.explanation || '',
          keyMatches: parsed.key_matches || [],
          missingSkills: parsed.missing_skills || [],
          recommendations: parsed.recommendations || []
        };
        console.log('Parsed compatibility score:', compatibilityScore);
      } catch (e) {
        console.error('Error parsing compatibility result:', e);
        // If parsing fails, still continue but with score of 0
      }

      // Save to scored jobs table
      const SCORED_JOBS_TABLE = process.env.SAVED_JOBS_TABLE_NAME;
      let savedToTable = false;
      
      if (SCORED_JOBS_TABLE && body.jobDetails) {
        try {
          console.log('Saving to scored jobs table:', SCORED_JOBS_TABLE);
          
          // Determine the userId to use (Identity Pool ID for backward compatibility)
          const tableUserId = body.identityId || userId || claims?.sub;
          
          // Get the Cognito User Pool sub (this is what we'll query with)
          const cognitoUserId = claims?.sub || userId;
          
          if (!tableUserId) {
            console.error('No user ID available for saving to table');
          } else {
            // Use the same format as your save_job Lambda
            const item = {
              userId: tableUserId,  // Keep using Identity Pool ID for primary key
              cognitoUserId: cognitoUserId,  // ADD THIS: Cognito User Pool sub for GSI queries
              jobId: body.jobDetails.jobId,
              savedAt: new Date().toISOString(),
              jobDetails: {
                title: body.jobDetails.title || '',
                company: body.jobDetails.company || '',
                location: body.jobDetails.location || '',
                description: body.jobDetails.description || '',
                requirements: body.jobDetails.requirements || [],
                url: body.jobDetails.url || '',
                source: body.jobDetails.source || '',
                salary: body.jobDetails.salary || '',
                jobType: body.jobDetails.jobType || '',
                experienceLevel: body.jobDetails.experienceLevel || 'Internship/Entry Level',
                skills: body.jobDetails.skills || []
              },
              score: compatibilityScore,
              scoreDetails: scoreDetails,
              lastScored: new Date().toISOString(),
              notes: '',
              applicationStatus: 'scored',
              applicationDate: null,
              cvFileName: fileName
            };
            
            // Log what we're saving for debugging
            console.log('Saving with userId:', tableUserId);
            console.log('Saving with cognitoUserId:', cognitoUserId);
            
            await docClient.send(new PutCommand({
              TableName: SCORED_JOBS_TABLE,
              Item: item
            }));
            
            console.log('Successfully saved scored job to table for jobId:', body.jobDetails.jobId);
            savedToTable = true;
          }
        } catch (error) {
          console.error('Error saving to scored jobs table:', error);
          // Don't fail the request if storage fails
        }
      } else {
        console.log('Skipping table save - Table:', SCORED_JOBS_TABLE ? 'exists' : 'not configured', 
                   '- Job details:', body.jobDetails ? 'provided' : 'not provided');
      }
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ 
          translated: analysisResult,
          status: "success",
          fileName: fileName,
          score: compatibilityScore,
          scoreDetails: scoreDetails,
          savedToTable: savedToTable
        })
      };
    } catch (error) {
      console.error('CV Analysis error:', error);
      return {
        statusCode: error.statusCode || 500,
        headers,
        body: JSON.stringify({ 
          error: error.message || "Error processing CV analysis request",
          status: "error"
        })
      };
    }
  }
  
  // Return the basic response for GET requests
  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({ 
      message: "Hello from CV Analysis Lambda!",
      userInfo: userData,
      secretName: secretName,
      secretStatus: secretValue,
      hasApiKey: apiKey ? true : false,
      usage: "Send a POST request with fileName, bucketName, and identityId for CV analysis"
    })
  };
};

// Function to call ChatGPT API for CV analysis with configurable prompt
async function analyzeCVWithChatGPT(apiKey, cvContent, fileName, customSystemPrompt = null, customUserPromptTemplate = null) {
  // Get the system prompt from environment variable
  const systemPrompt = customSystemPrompt || process.env.CHATGPT_SYSTEM_PROMPT;
  
  // Check if system prompt is available
  if (!systemPrompt) {
    throw new Error('No system prompt provided. Please set CHATGPT_SYSTEM_PROMPT environment variable or provide systemPrompt in request body.');
  }
  
  // Get user prompt template from environment variable
  const userPromptTemplate = customUserPromptTemplate || process.env.CHATGPT_USER_PROMPT_TEMPLATE || `Please analyse this CV:\n\nFilename: {fileName}\n\nContent:\n{cvContent}`;
  
  // Replace placeholders in user prompt
  const userPrompt = userPromptTemplate
    .replace('{fileName}', fileName)
    .replace('{cvContent}', cvContent);
  
  // Prepare the request payload with CV analysis prompt
  const data = JSON.stringify({
    model: process.env.CHATGPT_MODEL || "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: systemPrompt
      },
      {
        role: "user",
        content: userPrompt
      }
    ],
    temperature: parseFloat(process.env.CHATGPT_TEMPERATURE || "0.3"),
    max_tokens: parseInt(process.env.CHATGPT_MAX_TOKENS || "1000")
  });

  // Options for the HTTPS request
  const options = {
    hostname: 'api.openai.com',
    path: '/v1/chat/completions',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
      'Content-Length': Buffer.byteLength(data)
    }
  };

  // Return a Promise that resolves with the API response
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let responseData = '';

      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        try {
          const parsedData = JSON.parse(responseData);
          
          if (res.statusCode !== 200) {
            console.error('API error:', parsedData);
            const error = new Error(parsedData.error?.message || 'Unknown API error');
            error.statusCode = res.statusCode;
            reject(error);
            return;
          }
          
          const analysisResult = parsedData.choices[0].message.content.trim();
          
          // Log the analysis for debugging
          console.log('CV Analysis completed successfully');
          
          resolve(analysisResult);
        } catch (error) {
          console.error('Error parsing API response:', error);
          reject(new Error('Failed to parse API response'));
        }
      });
    });

    req.on('error', (error) => {
      console.error('Request error:', error);
      reject(error);
    });

    req.write(data);
    req.end();
  });
}