const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');
const secretsClient = new SecretsManagerClient();
const https = require('https');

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
  if (claims) {
    userData = "User: " + (claims.email || claims.sub || 'authenticated user');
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
  
  // For POST requests with text to translate
  if (event.httpMethod === 'POST' && apiKey) {
    try {
      // Parse the request body
      const body = JSON.parse(event.body || '{}');
      const textToTranslate = body.text;
      
      // Validate input
      if (!textToTranslate || textToTranslate.trim() === '') {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ 
            error: "Missing or empty text input" 
          })
        };
      }
      
      // Call ChatGPT API
      const translatedText = await callChatGPTAPI(apiKey, textToTranslate);
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ 
          original: textToTranslate,
          translated: translatedText,
          status: "success"
        })
      };
    } catch (error) {
      console.error('Translation error:', error);
      return {
        statusCode: error.statusCode || 500,
        headers,
        body: JSON.stringify({ 
          error: error.message || "Error processing translation request",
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
      message: "Hello from CHATGPT Lambda!",
      userInfo: userData,
      secretName: secretName,
      secretStatus: secretValue,
      hasApiKey: apiKey ? true : false,
      usage: "Send a POST request with a 'text' field to translate to French"
    })
  };
};

// Function to call ChatGPT API
async function callChatGPTAPI(apiKey, text) {
  // Prepare the request payload
  const data = JSON.stringify({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "You are a French translator. Translate the text to French. If the input is not a proper word or phrase in any language, respond with an error message in JSON format with a field 'error' explaining the issue."
      },
      {
        role: "user",
        content: text
      }
    ],
    temperature: 0.3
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
          
          const translationResult = parsedData.choices[0].message.content.trim();
          
          // Check if the response contains an error message
          if (translationResult.includes('"error"')) {
            try {
              const errorObj = JSON.parse(translationResult);
              if (errorObj.error) {
                const error = new Error(errorObj.error);
                error.statusCode = 400; // Bad Request
                reject(error);
                return;
              }
            } catch (e) {
              // Not JSON with error field, continue with the translation
            }
          }
          
          resolve(translationResult);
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