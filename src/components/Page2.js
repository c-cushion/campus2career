import React, { useEffect, useState } from 'react';
import { Flex, View, Button, Text, Heading, Loader } from '@aws-amplify/ui-react';
import { fetchAuthSession, getCurrentUser } from 'aws-amplify/auth';
import awsConfig from '../aws-exports'; 

const Page2 = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [apiResponse, setApiResponse] = useState('');
  const [error, setError] = useState('');
  const [userInfo, setUserInfo] = useState(null);
  
  const API_NAME = 'chatgpt';

  useEffect(() => {
    const checkAuth = async () => {
      try {
        setIsLoading(true);
        
        // Get the current authenticated user
        const user = await getCurrentUser();
        console.log('Current user:', user);
        setUserInfo(user);
        
        // Get the auth session to confirm we have valid tokens
        const session = await fetchAuthSession();
        console.log('Auth session:', session);
        
        // If we got here, we're authenticated
        setIsAuthenticated(true);
        setError('');
      } catch (err) {
        console.error('Authentication error:', err);
        setIsAuthenticated(false);
        setError(`Authentication error: ${err.message}`);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const handleClick = async () => {
    try {
      setError('');
      setApiResponse('');
      setIsLoading(true);
      
      // Get the current auth session to extract the token
      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken;
      
      if (!idToken) {
        throw new Error('No authentication token available');
      }
      
      
      // Find the API endpoint for '${API_NAME}'
      const apiConfig = awsConfig.aws_cloud_logic_custom.find(
        api => api.name === API_NAME
      );
      
      if (!apiConfig) {
        throw new Error("API '${API_NAME}' not found in aws-exports.js configuration");
      }
      
      const apiEndpoint = `${apiConfig.endpoint}/${API_NAME}`;
      console.log('Using API endpoint:', apiEndpoint);
      
      // Use fetch with the dynamically determined endpoint
      const response = await fetch(apiEndpoint, {
        method: 'GET',
        headers: {
          'Authorization': idToken.toString(),
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      
      const data = await response.json();
      setApiResponse(JSON.stringify(data, null, 2));
    } catch (error) {
      console.error('Error calling API:', error);
      setError(`Error: ${error.message || JSON.stringify(error)}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View padding="1.5rem">
      <Flex
        direction="column"
        alignItems="center"
        justifyContent="center"
        gap="1.5rem"
        maxWidth="600px"
        margin="0 auto"
      >
        <Heading level={3}>API Test Page</Heading>
        
        {isLoading && <Loader size="large" />}
        
        {!isLoading && (
          <>
            <Text>Authentication Status: {isAuthenticated ? 'Authenticated' : 'Not Authenticated'}</Text>
            
            {userInfo && (
              <View padding="1rem" backgroundColor="rgba(0,0,0,0.05)" borderRadius="8px" width="100%">
                <Heading level={5}>User Info</Heading>
                <Text>Username: {userInfo.username}</Text>
              </View>
            )}
            
            <Button 
              onClick={handleClick} 
              disabled={!isAuthenticated || isLoading} 
              variation="primary" 
              size="large"
              loadingText="Calling API..."
              isLoading={isLoading}
            >
              Call API
            </Button>
            
            {apiResponse && (
              <View padding="1rem" backgroundColor="rgba(0,200,0,0.05)" borderRadius="8px" width="100%">
                <Heading level={5}>API Response</Heading>
                <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'break-word' }}>
                  {apiResponse}
                </pre>
              </View>
            )}
            
            {error && (
              <View padding="1rem" backgroundColor="rgba(255,0,0,0.05)" borderRadius="8px" width="100%">
                <Heading level={5}>Error</Heading>
                <Text color="red">{error}</Text>
              </View>
            )}
          </>
        )}
      </Flex>
    </View>
  );
};

export default Page2;