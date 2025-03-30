const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');
const secretsClient = new SecretsManagerClient();

exports.handler = async (event) => {
  console.log('Starting Lambda function');
  
  // Get the environment variable
  const secretName = process.env.CHATGPT_SECRET_NAME || "not set";
  console.log('Secret name:', secretName);
  
  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': 'http://localhost:3000',
    'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
    'Access-Control-Allow-Methods': 'GET,OPTIONS',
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
  }
  
  // Return the response
  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({ 
      message: "Hello from CHATGPT Lambda!",
      userInfo: userData,
      secretName: secretName,
      secretStatus: secretValue,
      hasApiKey: apiKey ? true : false
    })
  };
};