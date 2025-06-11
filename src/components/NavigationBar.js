import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Flex, Text } from '@aws-amplify/ui-react';

const NavigationBar = ({ signOut, username, isAuthenticated }) => {
  const navigate = useNavigate();

  const handleNavigation = (page) => {
    navigate(page);
  };

  const handleLogin = () => {
    // Call the toggleAuth function from props to show the Amplify auth UI
    signOut(); // Use the existing signOut prop which toggles auth when user is not authenticated
  };

  const handleSignUp = () => {
    // Call the toggleAuth function from props to show the Amplify auth UI
    // We can add a parameter to indicate signup mode if needed
    signOut(true); // Pass true to indicate signup mode
  };

  return (
    <Flex direction="column" width="100%">
      {/* Top bar with Brand and Sign Out/Login - Updated to match login screen */}
      <Flex 
        direction="row" 
        justifyContent="center"
        alignItems="center"
        padding="1rem 2rem"
        backgroundColor="#2e3a46"
        width="100%"
        position="relative"
      >
        {/* Logo - Positioned absolutely on the left */}
        <div style={{ 
          position: 'absolute', 
          left: '2rem',
          display: 'flex',
          alignItems: 'center',
          cursor: 'pointer'
        }}
        onClick={() => handleNavigation('/')}
        >
          <img 
            src="/campus2career_logo.png" 
            alt="Campus2Career Logo" 
            style={{ 
              height: '90px',
              width: 'auto'
            }}
          />
        </div>

        {/* Brand Name - Centered */}
        <Text
          variation="primary"
          fontSize="2.5rem"
          fontWeight="bold"
          onClick={() => handleNavigation('/')}
          style={{ 
            cursor: 'pointer',
            color: 'white'
          }}
        >
          Campus2Career
        </Text>

        {/* Authentication Buttons - Positioned absolutely */}
        {isAuthenticated ? (
          <div style={{ 
            position: 'absolute', 
            right: '2rem',
            zIndex: 5
          }}>
            <Button
              onClick={signOut}
              variation="primary"
              size="small"
            >
              Sign Out
            </Button>
          </div>
        ) : (
          <div style={{ 
            position: 'absolute', 
            right: '2rem',
            zIndex: 5
          }}>
            <Flex direction="row" gap="1rem">
              <Button
                variation="primary"
                onClick={handleLogin}
              >
                Sign In
              </Button>
              <Button
                variation="primary"
                backgroundColor="#3498DB"
                onClick={handleSignUp}
              >
                Create Account
              </Button>
            </Flex>
          </div>
        )}
      </Flex>

      {/* Navigation Links - Only show if authenticated */}
      {isAuthenticated && (
        <Flex 
          direction="row" 
          justifyContent="center"
          gap="3rem"
          padding="1rem"
          backgroundColor="#f8f9fa"
          borderBottom="1px solid #e9ecef"
        >
          <Button
            onClick={() => handleNavigation('/AccountDetails')}
            variation="link"
            size="medium"
          >
            Account Details
          </Button>
          <Button
            onClick={() => handleNavigation('/Test')}
            variation="link"
            size="medium"
          >
            Test
          </Button>
          <Button
            onClick={() => handleNavigation('/fileManager')}
            variation="link"
            size="medium"
          >
            File Manager
          </Button>
          <Button
            onClick={() => handleNavigation('/CvAssistance')}
            variation="link"
            size="medium"
          >
            CV Assistance
          </Button>
        </Flex>
      )}
    </Flex>
  );
};

export default NavigationBar;