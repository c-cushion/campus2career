import React, { useState } from 'react';
import { Button, Flex, Text } from '@aws-amplify/ui-react';

const NavigationBar = ({ signOut, username }) => {
  const [currentPage, setCurrentPage] = useState('home');

  const handleNavigation = (page) => {
    setCurrentPage(page);
  };

  return (
    <Flex direction="column" width="100%">
      {/* Top bar with Brand and Sign Out */}
      <Flex 
        direction="row" 
        justifyContent="center"
        alignItems="center"
        position="relative"
      >
        {/* Brand Name */}
        <Text
          variation="primary"
          fontSize="2.5rem"      // Significantly increased font size
          fontWeight="bold"
          onClick={() => handleNavigation('home')}
          style={{ 
            cursor: 'pointer',
            textAlign: 'center',
            color: '#008296'     // Matching AWS Amplify primary button color
          }}
        >
          Campus2Career
        </Text>

        {/* Sign Out button positioned absolutely */}
        <Button
          onClick={signOut}
          variation="primary"
          size="small"
          style={{
            position: 'absolute',
            right: '1.5rem'
          }}
        >
          Sign Out
        </Button>
      </Flex>

      {/* Navigation Links */}
      <Flex 
        direction="row" 
        justifyContent="center"
        gap="2rem"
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
    </Flex>
  );
};

export default NavigationBar;