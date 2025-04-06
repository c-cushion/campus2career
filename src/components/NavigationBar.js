import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Flex, Text } from '@aws-amplify/ui-react';

const NavigationBar = ({ signOut, username, isAuthenticated }) => {
  const navigate = useNavigate();

  const handleNavigation = (page) => {
    navigate(page);
  };

  return (
    <Flex direction="column" width="100%">
      {/* Top bar with Brand and Sign Out/Login */}
      <Flex 
        direction="row" 
        justifyContent="center"
        alignItems="center"
        padding="1.5rem"
        position="relative"
      >
        {/* Brand Name */}
        <Text
          variation="primary"
          fontSize="4.5rem"
          fontWeight="bold"
          onClick={() => handleNavigation('/')}
          style={{ 
            cursor: 'pointer',
            textAlign: 'center',
            color: '#008296'
          }}
        >
          Campus2Career
        </Text>

        {/* Sign Out/Login button positioned absolutely */}
        <Button
          onClick={signOut}
          variation="primary"
          size="small"
          style={{
            position: 'absolute',
            right: '1.5rem'
          }}
        >
          {isAuthenticated ? 'Sign Out' : 'Login/Signup'}
        </Button>
      </Flex>

      {/* Navigation Links - Only show if authenticated */}
      {isAuthenticated && (
        <Flex 
          direction="row" 
          justifyContent="center"
          gap="3rem"
          paddingTop="1rem"
        >
          <Button
            onClick={() => handleNavigation('/AccountDetails')}
            variation="link"
            size="medium"
          >
            Account Details
          </Button>
          <Button
            onClick={() => handleNavigation('/page2')}
            variation="link"
            size="medium"
          >
            PAGE2
          </Button>
          <Button
            onClick={() => handleNavigation('/fileManager')}
            variation="link"
            size="medium"
          >
            File Manager
          </Button>
        </Flex>
      )}
    </Flex>
  );
};

export default NavigationBar;