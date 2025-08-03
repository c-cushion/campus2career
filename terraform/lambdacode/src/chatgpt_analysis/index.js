const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');
const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
// ===== NEW IMPORTS FOR DYNAMODB =====
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand } = require('@aws-sdk/lib-dynamodb');
const { v4: uuidv4 } = require('uuid');
// ===== END NEW IMPORTS =====

const secretsClient = new SecretsManagerClient();
const s3Client = new S3Client();
// ===== NEW DYNAMODB CLIENT =====
const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);
// ===== END NEW DYNAMODB CLIENT =====

const https = require('https');
const mammoth = require('mammoth');
const pdf = require('pdf-parse');

// ===== NEW DYNAMODB FUNCTIONS =====
// Get table name from environment variable
const DYNAMODB_TABLE_NAME = process.env.CV_ANALYSIS_TABLE_NAME;

// Function to parse CV analysis sections
function parseCVAnalysis(analysisText) {
    const sections = {
        structure: '',
        content: '',
        keywords: '',
        score: 0
    };
    
    try {
        const structureMatch = analysisText.match(/STRUCTURE:\s*(.+?)(?=\n\nCONTENT:|$)/s);
        if (structureMatch) sections.structure = structureMatch[1].trim();
        
        const contentMatch = analysisText.match(/CONTENT:\s*(.+?)(?=\n\nKEYWORDS:|$)/s);
        if (contentMatch) sections.content = contentMatch[1].trim();
        
        const keywordsMatch = analysisText.match(/KEYWORDS:\s*(.+?)(?=\n\nSCORE:|$)/s);
        if (keywordsMatch) sections.keywords = keywordsMatch[1].trim();
        
        const scoreMatch = analysisText.match(/SCORE:\s*(\d+)/);
        if (scoreMatch) sections.score = parseInt(scoreMatch[1]);
    } catch (error) {
        console.error('Error parsing CV analysis:', error);
    }
    
    return sections;
}

// Function to store analysis in DynamoDB
async function storeInDynamoDB(userId, userEmail, fileName, analysisResult, cognitoUserId) {
    // Check if DynamoDB is configured
    if (!DYNAMODB_TABLE_NAME) {
        console.log('CV_ANALYSIS_TABLE_NAME not set, skipping DynamoDB storage');
        return null;
    }
    
    try {
        const analysis = parseCVAnalysis(analysisResult);
        const timestamp = Date.now();
        
        const item = {
            userId: userId,
            cognitoUserId: cognitoUserId,
            timestamp: timestamp,
            analysisId: uuidv4(),
            userEmail: userEmail,
            fileName: fileName,
            structureFeedback: analysis.structure,
            contentFeedback: analysis.content,
            keywordsFeedback: analysis.keywords,
            score: analysis.score,
            fullAnalysis: analysisResult,
            createdAt: new Date(timestamp).toISOString(),
            ttl: Math.floor(timestamp / 1000) + (30 * 24 * 60 * 60) // 30 days TTL
        };
        
        await docClient.send(new PutCommand({
            TableName: DYNAMODB_TABLE_NAME,
            Item: item
        }));
        
        console.log('Successfully stored CV analysis in DynamoDB');
        return { 
            analysisId: item.analysisId, 
            score: item.score,
            timestamp: item.timestamp 
        };
        
    } catch (error) {
        console.error('DynamoDB storage error:', error);
        return null;
    }
}
// ===== END NEW DYNAMODB FUNCTIONS =====

exports.handler = async (event) => {
  console.log('Starting Lambda function');
  
  // Get the environment variable
  const secretName = process.env.CHATGPT_SECRET_NAME || "not set";
  console.log('Secret name:', secretName);
  
  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': 'http://localhost:3000',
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
    userId = claims.sub; // This is the user's unique identifier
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
      
      /* Request body can now include:
       * - s3Uri: S3 URI of the file (e.g., "s3://bucket/key")
       * - fileName: Name of the file
       * - bucketName: S3 bucket name (optional if s3Uri provided)
       * - s3Key: S3 object key (optional if s3Uri provided)
       * - identityId: User's Cognito Identity ID (for legacy format)
       * - systemPrompt: Custom system prompt to override the default (optional)
       * - userPromptTemplate: Custom user prompt template (optional)
       */
      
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

      // ===== DEBUG LOGGING =====
      console.log('DynamoDB Debug Info:');
      console.log('- Table Name from env:', DYNAMODB_TABLE_NAME || 'NOT SET');
      console.log('- User ID:', userId || 'NOT FOUND');
      console.log('- User ID (claims.sub):', claims?.sub || 'NOT FOUND');
      console.log('- User Email:', claims?.email || 'NOT FOUND');
      console.log('- Claims object:', JSON.stringify(claims, null, 2));
      // ===== END DEBUG =====
      
      // ===== STORE IN DYNAMODB =====
      let dynamoResult = null;
      // Use identityId instead of userId
      let userIdentityId = body.identityId;

      if (userIdentityId && DYNAMODB_TABLE_NAME) {
        console.log('Attempting to store in DynamoDB...');
        dynamoResult = await storeInDynamoDB(
          userIdentityId,  // This will now be the Cognito Identity ID
          claims?.email || 'unknown',
          fileName,
          analysisResult, 
          claims?.sub
        );
        console.log('DynamoDB storage result:', dynamoResult);
      } else {
        console.log('Skipping DynamoDB storage - missing identityId or table name');
        console.log('identityId:', userIdentityId);
        console.log('DYNAMODB_TABLE_NAME:', DYNAMODB_TABLE_NAME);
      }
      // ===== END DYNAMODB STORAGE =====

      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ 
          translated: analysisResult, // Keep the same field name for compatibility
          status: "success",
          fileName: fileName,
          // ===== NEW: ADD STORAGE INFO =====
          stored: dynamoResult ? true : false,
          storageDetails: dynamoResult
          // ===== END STORAGE INFO =====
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