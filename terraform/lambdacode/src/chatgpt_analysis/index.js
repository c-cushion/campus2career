const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');
const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const secretsClient = new SecretsManagerClient();
const s3Client = new S3Client();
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
      
      // Call ChatGPT API for CV analysis
      const analysisResult = await analyzeCVWithChatGPT(apiKey, cvContent, fileName);
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ 
          translated: analysisResult, // Keep the same field name for compatibility
          status: "success",
          fileName: fileName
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

// Function to call ChatGPT API for CV analysis (same as before)
async function analyzeCVWithChatGPT(apiKey, cvContent, fileName) {
  // Prepare the request payload with CV analysis prompt
  const data = JSON.stringify({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are an expert CV/Resume analyst and career adviser based in the UK. Analyse the provided CV content and provide specific, actionable feedback using British English spelling and grammar throughout your response.

        Focus on:
        1. Structure and formatting
        2. Content quality and impact
        3. Keywords and ATS (Applicant Tracking System) optimisation
        4. Overall effectiveness for UK job market

        IMPORTANT: Use British English spelling (e.g., organisation not organization, optimise not optimize, analyse not analyze, colour not color, centre not center, programme not program, specialise not specialize, etc.)

        Provide your response in EXACTLY this format:

        STRUCTURE: [2-3 sentences about the CV's organisation, layout, sections, and visual hierarchy. Consider UK CV conventions.]

        CONTENT: [2-3 sentences about work experience descriptions, achievements, quantifiable results, and skills presentation. Reference UK job market expectations.]

        KEYWORDS: [2-3 sentences about industry-relevant keywords, ATS optimisation, missing key terms, and technical skills. Consider UK terminology and spellings.]

        SCORE: [A number from 0-100 representing overall CV quality]

        Be specific and constructive in your feedback. Reference actual content from the CV when possible. Ensure all feedback uses British spelling and terminology appropriate for the UK job market.`
      },
      {
        role: "user",
        content: `Please analyse this CV:\n\nFilename: ${fileName}\n\nContent:\n${cvContent}`
      }
    ],
    temperature: 0.3,
    max_tokens: 1000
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