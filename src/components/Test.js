import React, { useEffect, useState } from 'react';
import { Flex, View, Button, Text, Heading, Loader, TextField, Card } from '@aws-amplify/ui-react';
import { fetchAuthSession, getCurrentUser } from 'aws-amplify/auth';
import awsConfig from '../aws-exports'; 

const TranslationPage = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [apiStatus, setApiStatus] = useState('');
  const [error, setError] = useState('');
  const [userInfo, setUserInfo] = useState(null);
  const [textToTranslate, setTextToTranslate] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [authToken, setAuthToken] = useState('');
  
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

  const handleCheckAPI = async () => {
    try {
      setError('');
      setApiStatus('');
      setIsLoading(true);
      
      // Get the current auth session to extract the token
      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken;
      
      if (!idToken) {
        throw new Error('No authentication token available');
      }
      
      // Find the API endpoint for the API
      const apiConfig = awsConfig.aws_cloud_logic_custom.find(
        api => api.name === API_NAME
      );
      
      if (!apiConfig) {
        throw new Error(`API '${API_NAME}' not found in aws-exports.js configuration`);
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
      setApiStatus(JSON.stringify(data, null, 2));
    } catch (error) {
      console.error('Error checking API:', error);
      setError(`Error: ${error.message || JSON.stringify(error)}`);
    } finally {
      setIsLoading(false);
    }
  };

  const displayAuthToken = async () => {
    try {
      setIsLoading(true);
      
      // Get the current auth session to extract the token
      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken;
      
      if (!idToken) {
        throw new Error('No authentication token available');
      }
      
      const tokenString = idToken.toString();
      
      // Get full token for debugging but only show preview in UI
      const tokenPreview = `${tokenString.substring(0, 15)}...${tokenString.substring(tokenString.length - 15)}`;
      console.log('Full auth token:', tokenString);
      
      setAuthToken(tokenString);
      setApiStatus(JSON.stringify({
        message: "Your authentication token (use for API testing)",
        tokenPreview: tokenPreview,
        fullToken: tokenString
      }, null, 2));
    } catch (error) {
      console.error('Error getting token:', error);
      setError(`Error getting token: ${error.message || JSON.stringify(error)}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTranslate = async () => {
    if (!textToTranslate.trim()) {
      setError('Please enter text to translate');
      return;
    }
  
    try {
      setError('');
      setTranslatedText('');
      setIsTranslating(true);
      
      // Get the current auth session to extract the token
      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken;
      
      if (!idToken) {
        throw new Error('No authentication token available');
      }
      
      // Find the API endpoint for the API
      const apiConfig = awsConfig.aws_cloud_logic_custom.find(
        api => api.name === API_NAME
      );
      
      if (!apiConfig) {
        throw new Error(`API '${API_NAME}' not found in aws-exports.js configuration`);
      }
      
      const apiEndpoint = `${apiConfig.endpoint}/${API_NAME}`;
      console.log('API Endpoint:', apiEndpoint);
      
      // Add date header to satisfy AWS requirements
      const now = new Date().toUTCString();
      
      // Try with explicit headers matching what API Gateway test expects
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Authorization': idToken.toString(),
          'Content-Type': 'application/json',
          'Date': now
        },
        body: JSON.stringify({ text: textToTranslate })
      });
      
      console.log('Response status:', response.status);
      
      // Get full response details
      const responseText = await response.text();
      console.log('Response body:', responseText);
      
      try {
        const data = JSON.parse(responseText);
        
        if (!response.ok) {
          throw new Error(data.message || data.error || `HTTP error! Status: ${response.status}`);
        }
        
        if (data.error) {
          throw new Error(data.error);
        }
        
        setTranslatedText(data.translated);
      } catch (parseError) {
        console.error('Error parsing response:', parseError);
        throw new Error(`HTTP error! Status: ${response.status}. Response: ${responseText}`);
      }
    } catch (error) {
      console.error('Translation error:', error);
      setError(`Error: ${error.message || JSON.stringify(error)}`);
    } finally {
      setIsTranslating(false);
    }
  };

  const testPostRequest = async () => {
    if (!authToken) {
      setError('Please get auth token first');
      return;
    }
    
    try {
      setError('');
      setIsLoading(true);
      
      // Find the API endpoint
      const apiConfig = awsConfig.aws_cloud_logic_custom.find(
        api => api.name === API_NAME
      );
      
      if (!apiConfig) {
        throw new Error(`API '${API_NAME}' not found in aws-exports.js configuration`);
      }
      
      const apiEndpoint = `${apiConfig.endpoint}/${API_NAME}`;
      console.log('Manual POST test to:', apiEndpoint);
      
      // Manual test with the saved token
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Authorization': authToken,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text: "Hello world" })
      });
      
      console.log('Test POST status:', response.status);
      
      const responseText = await response.text();
      console.log('Test POST response:', responseText);
      
      setApiStatus(JSON.stringify({
        testResult: {
          status: response.status,
          statusText: response.statusText,
          response: responseText.slice(0, 500) // Limit length for display
        }
      }, null, 2));
    } catch (error) {
      console.error('Test POST error:', error);
      setError(`Test error: ${error.message || JSON.stringify(error)}`);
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
        <Heading level={3}>French Translation Service</Heading>
        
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
            
            <Card width="100%">
              <Heading level={4} padding="0.5rem 0">Text Translator</Heading>
              <Text>Enter text to translate to French</Text>
              
              <TextField
                label="Text to translate"
                value={textToTranslate}
                onChange={(e) => setTextToTranslate(e.target.value)}
                placeholder="Enter English text here"
                isDisabled={!isAuthenticated || isTranslating}
                width="100%"
                marginBottom="1rem"
              />
              
              <Button 
                onClick={handleTranslate} 
                disabled={!isAuthenticated || isTranslating || !textToTranslate.trim()} 
                variation="primary" 
                size="large"
                loadingText="Translating..."
                isLoading={isTranslating}
                width="100%"
              >
                Translate to French
              </Button>
              
              {translatedText && (
                <View padding="1rem" backgroundColor="rgba(0,200,150,0.05)" borderRadius="8px" width="100%" marginTop="1rem">
                  <Heading level={5}>French Translation</Heading>
                  <Text fontWeight="bold">{translatedText}</Text>
                </View>
              )}
            </Card>
            
            <Flex direction="column" width="100%" marginTop="1rem" gap="0.5rem">
              <Flex direction="row" gap="0.5rem">
                <Button 
                  onClick={handleCheckAPI} 
                  disabled={!isAuthenticated || isLoading} 
                  variation="link" 
                  size="small"
                >
                  Check API Status
                </Button>
                
                <Button 
                  onClick={displayAuthToken} 
                  disabled={!isAuthenticated || isLoading} 
                  variation="link" 
                  size="small"
                >
                  Get Auth Token
                </Button>
                
                {authToken && (
                  <Button 
                    onClick={testPostRequest} 
                    disabled={!isAuthenticated || isLoading} 
                    variation="link" 
                    size="small"
                  >
                    Test POST Request
                  </Button>
                )}
              </Flex>
              
              {apiStatus && (
                <View padding="1rem" backgroundColor="rgba(0,200,0,0.05)" borderRadius="8px" width="100%" marginTop="0.5rem">
                  <Heading level={5}>API Info</Heading>
                  <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'break-word' }}>
                    {apiStatus}
                  </pre>
                </View>
              )}
            </Flex>
            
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

export default TranslationPage;