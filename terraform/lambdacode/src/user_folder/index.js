// Lambda function to create a secure folder for a new user in S3
// This includes:
// 1. Creating a folder with the user's ID
// 2. Setting up encryption for the folder
// 3. Creating an IAM policy that grants the user access only to their folder

const AWS = require('aws-sdk');
const s3 = new AWS.S3();
const iam = new AWS.IAM();

exports.handler = async (event) => {
  console.log('Event received:', JSON.stringify(event, null, 2));

  try {
    // Check if this is a Cognito trigger or API request
    if (event.triggerSource && event.triggerSource === 'PostConfirmation_ConfirmSignUp') {
      // Cognito Post Confirmation trigger
      // Extract user details from the event
      const userId = event.userName;
      const userEmail = event.request.userAttributes.email;
      
      console.log(`Creating S3 folder for new Cognito user: ${userId} (${userEmail})`);
      
      await createUserFolder(userId, userEmail);
      
      // Return the event to continue the Cognito flow
      return event;
    } else {
      // API Gateway request
      const body = JSON.parse(event.body || '{}');
      
      // Extract user details
      const userId = body.userId; // This should be a unique identifier for the user
      const userEmail = body.email; // User's email for policy naming
      
      if (!userId) {
        return {
          statusCode: 400,
          body: JSON.stringify({ message: 'User ID is required' })
        };
      }
      
      const result = await createUserFolder(userId, userEmail);
      
      return {
        statusCode: 200,
        body: JSON.stringify(result)
      };
    }
  } catch (error) {
    console.error('Error creating user folder:', error);
    
    // If this is a Cognito trigger, don't fail the authentication flow
    if (event.triggerSource) {
      return event;
    }
    
    // For API requests, return an error response
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: 'Error creating user folder',
        error: error.message
      })
    };
  }
};

// Function to create a user folder and IAM policy
async function createUserFolder(userId, userEmail) {
  // 1. Create a folder (prefix) for the user in S3
  const bucketName = process.env.USER_FILES_BUCKET;
  const userPrefix = `users/${userId}/`;
  
  console.log(`Creating folder in bucket ${bucketName} with prefix ${userPrefix}`);
  
  // Create an empty object to establish the prefix
  await s3.putObject({
    Bucket: bucketName,
    Key: userPrefix,
    Body: '',
    // Enable server-side encryption
    ServerSideEncryption: 'aws:kms',
  }).promise();
  
  // 2. Create IAM policy for the user
  const policyName = `s3-access-for-${userId.replace(/[^a-zA-Z0-9]/g, '-')}`;
  const policyDocument = {
    Version: '2012-10-17',
    Statement: [
      {
        Effect: 'Allow',
        Action: [
          's3:PutObject',
          's3:GetObject',
          's3:DeleteObject',
          's3:ListObjects'
        ],
        Resource: [
          `arn:aws:s3:::${bucketName}/${userPrefix}*`
        ]
      },
      {
        Effect: 'Allow',
        Action: [
          's3:ListBucket'
        ],
        Resource: [
          `arn:aws:s3:::${bucketName}`
        ],
        Condition: {
          StringLike: {
            's3:prefix': [
              userPrefix,
              `${userPrefix}*`
            ]
          }
        }
      }
    ]
  };
  
  // Create the policy
  const policy = await iam.createPolicy({
    PolicyName: policyName,
    PolicyDocument: JSON.stringify(policyDocument),
    Description: `Policy for user ${userId} to access their folder in S3`
  }).promise();
  
  // 3. Generate pre-signed URLs for immediate use (optional)
  const uploadUrl = await s3.getSignedUrlPromise('putObject', {
    Bucket: bucketName,
    Key: `${userPrefix}placeholder.txt`,
    Expires: 3600, // URL expires in 1 hour
    ContentType: 'text/plain',
    // Ensure encryption is used for uploads
    ServerSideEncryption: 'aws:kms'
  });
  
  console.log(`Successfully created folder and policy for user ${userId}`);
  
  return {
    message: 'User folder created successfully',
    userFolder: userPrefix,
    policyArn: policy.Policy.Arn,
    uploadUrl: uploadUrl
  };
}