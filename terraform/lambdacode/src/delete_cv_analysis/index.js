// lambdacode/src/delete_cv_analysis/index.js

const { S3Client, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, DeleteCommand, QueryCommand } = require('@aws-sdk/lib-dynamodb');

const s3Client = new S3Client();
const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);

// Get configuration from environment variables
const DYNAMODB_TABLE_NAME = process.env.CV_ANALYSIS_TABLE_NAME;
const S3_BUCKET_NAME = process.env.S3_BUCKET_NAME;

exports.handler = async (event) => {
    console.log('Delete CV Lambda started');
    console.log('Event:', JSON.stringify(event, null, 2));
    
    // CORS headers - matching what your Terraform supports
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
    
    // Only handle POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }
    
    try {
        // Parse the request body
        const body = JSON.parse(event.body || '{}');
        const { fileName, identityId, bucketName } = body;
        
        // Validate required parameters
        if (!fileName || !identityId) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Missing required parameters: fileName and identityId' 
                })
            };
        }
        
        console.log(`Processing delete for identityId: ${identityId}, file: ${fileName}`);
        
        const results = {
            s3Deleted: false,
            dynamoDeleted: false,
            dynamoDeleteCount: 0,
            errors: []
        };
        
        // Delete from S3
        const s3BucketName = bucketName || S3_BUCKET_NAME;
        if (s3BucketName) {
            try {
                const s3Key = `private/${identityId}/${fileName}`;
                console.log(`Deleting from S3: ${s3BucketName}/${s3Key}`);
                
                await s3Client.send(new DeleteObjectCommand({
                    Bucket: s3BucketName,
                    Key: s3Key
                }));
                
                results.s3Deleted = true;
                console.log('Successfully deleted from S3');
            } catch (s3Error) {
                console.error('S3 deletion error:', s3Error);
                results.errors.push(`S3: ${s3Error.message}`);
                // Continue to try DynamoDB even if S3 fails
            }
        } else {
            console.log('S3_BUCKET_NAME not set, skipping S3 deletion');
            results.errors.push('S3_BUCKET_NAME not configured');
        }
        
        // Delete from DynamoDB
        if (DYNAMODB_TABLE_NAME) {
            try {
                // Query to find all items for this identityId and file
                const queryResult = await docClient.send(new QueryCommand({
                    TableName: DYNAMODB_TABLE_NAME,
                    KeyConditionExpression: 'userId = :userId',
                    FilterExpression: 'fileName = :fileName',
                    ExpressionAttributeValues: {
                        ':userId': identityId,  // Using identityId as userId
                        ':fileName': fileName
                    }
                }));
                
                console.log(`Found ${queryResult.Items?.length || 0} items to delete from DynamoDB`);
                
                if (queryResult.Items && queryResult.Items.length > 0) {
                    // Delete each item found
                    const deletePromises = queryResult.Items.map(item => 
                        docClient.send(new DeleteCommand({
                            TableName: DYNAMODB_TABLE_NAME,
                            Key: {
                                userId: item.userId,
                                timestamp: item.timestamp
                            }
                        }))
                    );
                    
                    await Promise.all(deletePromises);
                    
                    results.dynamoDeleted = true;
                    results.dynamoDeleteCount = queryResult.Items.length;
                    console.log(`Successfully deleted ${results.dynamoDeleteCount} items from DynamoDB`);
                } else {
                    console.log('No items found in DynamoDB to delete');
                }
            } catch (dynamoError) {
                console.error('DynamoDB deletion error:', dynamoError);
                results.errors.push(`DynamoDB: ${dynamoError.message}`);
            }
        } else {
            console.log('CV_ANALYSIS_TABLE_NAME not set, skipping DynamoDB deletion');
            results.errors.push('CV_ANALYSIS_TABLE_NAME not configured');
        }
        
        // Determine overall success
        const success = results.s3Deleted || results.dynamoDeleted;
        
        return {
            statusCode: success ? 200 : 500,
            headers,
            body: JSON.stringify({
                success: success,
                message: success 
                    ? `Successfully deleted ${fileName}` 
                    : `Failed to delete ${fileName}`,
                fileName: fileName,
                results: results
            })
        };
        
    } catch (error) {
        console.error('Unexpected error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                success: false,
                error: 'Internal server error',
                details: error.message
            })
        };
    }
};