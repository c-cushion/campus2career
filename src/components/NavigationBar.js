import React, { useState } from 'react';
import { Button, Flex, Text } from '@aws-amplify/ui-react';

const NavigationBar = ({ signOut, username, isAuthenticated }) => {
  const [currentPage, setCurrentPage] = useState('home');

  const handleNavigation = (page) => {
    setCurrentPage(page);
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
          onClick={() => handleNavigation('home')}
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
          {isAuthenticated ? 'Sign Out' : 'Login'}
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
            onClick={() => handleNavigation('home')}
            variation="link"
            size="medium"
          >
            Home
          </Button>
          <Button
            onClick={() => handleNavigation('dashboard')}
            variation="link"
            size="medium"
          >
            Dashboard
          </Button>
          <Button
            onClick={() => handleNavigation('profile')}
            variation="link"
            size="medium"
          >
            Profile
          </Button>
        </Flex>
      )}
    </Flex>
  );
};

export default NavigationBar;