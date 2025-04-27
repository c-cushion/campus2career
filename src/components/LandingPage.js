import React from 'react';
import { 
  Flex,
  View,
  Text,
  Heading,
  Button,
} from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import { useNavigate } from 'react-router-dom';

const LandingPage = ({ toggleAuth }) => {
  const navigate = useNavigate();

  const handleGetStarted = () => {
    // Call toggleAuth with true to indicate sign-up mode
    toggleAuth(true);
  };

  return (
    <View>
      {/* Hero Section */}
      <Flex 
        direction="column" 
        justifyContent="center" 
        alignItems="center"
        padding="3rem 1rem"
        backgroundColor="#E3F2FD"
        width="100%"
      >
        <Flex
          direction="column"
          justifyContent="center"
          alignItems="center"
          width="100%"
          maxWidth="800px"
          gap="1.5rem"
        >
          <Heading 
            level={1} 
            textAlign="center"
            fontSize="2.5rem"
          >
            AI-Powered Internship Platform
          </Heading>
          
          <Text
            textAlign="center"
            fontSize="1.2rem"
            color="#647686"
          >
            Find your perfect internship with intelligent CV feedback 
            and personalised job matching
          </Text>

          <Button
            variation="primary"
            backgroundColor="#3498DB"
            size="large"
            onClick={handleGetStarted}
            width="200px"
            fontSize="1.1rem"
            marginTop="1rem"
          >
            Get Started
          </Button>
        </Flex>
      </Flex>

      {/* How It Works Section */}
      <Flex
        direction="column"
        justifyContent="center"
        alignItems="center"
        padding="3rem 1rem"
        width="100%"
      >
        <Heading 
          level={2} 
          textAlign="center"
          marginBottom="3rem"
        >
          How It Works
        </Heading>

        <Flex
          direction={{base: 'column', medium: 'row'}}
          justifyContent="center"
          alignItems="stretch"
          width="100%"
          maxWidth="1200px"
          gap="2rem"
        >
          {/* Step 1 */}
          <Flex
            direction="column"
            alignItems="center"
            padding="2rem"
            gap="1rem"
            width={{base: '100%', medium: '33%'}}
            border="1px solid #E0E0E0"
            borderRadius="8px"
          >
            <Flex
              justifyContent="center"
              alignItems="center"
              backgroundColor="#E3F2FD"
              width="80px"
              height="80px"
              borderRadius="50%"
              marginBottom="1rem"
            >
              <Text color="#3498DB" fontSize="2rem" fontWeight="bold">1</Text>
            </Flex>
            <Heading level={4} textAlign="center">Upload Your CV</Heading>
            <Text textAlign="center" color="#647686">
              Get instant AI feedback and improvement tips
            </Text>
          </Flex>

          {/* Step 2 */}
          <Flex
            direction="column"
            alignItems="center"
            padding="2rem"
            gap="1rem"
            width={{base: '100%', medium: '33%'}}
            border="1px solid #E0E0E0"
            borderRadius="8px"
          >
            <Flex
              justifyContent="center"
              alignItems="center"
              backgroundColor="#E3F2FD"
              width="80px"
              height="80px"
              borderRadius="50%"
              marginBottom="1rem"
            >
              <Text color="#3498DB" fontSize="2rem" fontWeight="bold">2</Text>
            </Flex>
            <Heading level={4} textAlign="center">Discover Internships</Heading>
            <Text textAlign="center" color="#647686">
              Browse personalised internship matches
            </Text>
          </Flex>

          {/* Step 3 */}
          <Flex
            direction="column"
            alignItems="center"
            padding="2rem"
            gap="1rem"
            width={{base: '100%', medium: '33%'}}
            border="1px solid #E0E0E0"
            borderRadius="8px"
          >
            <Flex
              justifyContent="center"
              alignItems="center"
              backgroundColor="#E3F2FD"
              width="80px"
              height="80px"
              borderRadius="50%"
              marginBottom="1rem"
            >
              <Text color="#3498DB" fontSize="2rem" fontWeight="bold">3</Text>
            </Flex>
            <Heading level={4} textAlign="center">Apply With Ease</Heading>
            <Text textAlign="center" color="#647686">
              One-click applications to your top-matched roles
            </Text>
          </Flex>
        </Flex>
      </Flex>

    </View>
  );
};

export default LandingPage;