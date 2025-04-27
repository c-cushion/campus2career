import React from 'react';
import { 
  Flex,
  View,
  Text,
  Heading,
  Button,
  Card,
  Grid
} from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import { useNavigate } from 'react-router-dom';

const HomePage = ({ userAttributes  }) => {
  const navigate = useNavigate();

  const handleImprove = () => {
    // Navigate to CV improvement page
    navigate('/AccountDetails');
  };

  const handleViewAllTips = () => {
    // Navigate to all CV tips page
    navigate('/Test');
  };

  return (
    <View>
      {/* Welcome Card */}
      <Card borderRadius="8px" padding="2rem" margin="0 0 2rem 0">
        <Flex justifyContent="space-between">
          <Flex direction="column" gap="0.5rem">
            <Heading level={2}>Welcome back, {userAttributes?.given_name || 'User'}!</Heading>
            <Text color="#647686" fontSize="1.1rem">
              Your internship journey at a glance
            </Text>
          </Flex>
          
          <Card 
            borderRadius="8px"
            padding="1.5rem"
            backgroundColor="#F8F9FA"
            width="300px"
          >
            <Flex direction="column" gap="1rem">
              <Text fontWeight="bold" fontSize="1.1rem">Your CV Score</Text>
              <Flex direction="column" gap="0.5rem">
                <View 
                  backgroundColor="#E0E0E0" 
                  height="10px" 
                  borderRadius="5px"
                >
                  <View 
                    backgroundColor="#2ECC71" 
                    height="10px" 
                    width="65%" 
                    borderRadius="5px"
                  />
                </View>
                <Flex justifyContent="space-between">
                  <Text fontWeight="bold" fontSize="1.2rem">65/100</Text>
                  <Text 
                    color="#3498DB" 
                    fontWeight="bold"
                    onClick={handleImprove}
                    style={{ cursor: 'pointer' }}
                  >
                    Improve →
                  </Text>
                </Flex>
              </Flex>
            </Flex>
          </Card>
        </Flex>
      </Card>
      
      {/* Activity Card */}
      <Card borderRadius="8px" padding="2rem" margin="0 0 2rem 0">
        <Flex direction="column" gap="1.5rem">
          <Heading level={3}>Your Activity</Heading>
          
          <Flex 
            direction={{base: 'column', medium: 'row'}}
            gap="1rem"
          >
            <Card 
              borderRadius="8px"
              padding="1.5rem"
              backgroundColor="#F8F9FA"
              width={{base: '100%', medium: '33%'}}
            >
              <Flex justifyContent="space-between" alignItems="center">
                <Text color="#647686" fontSize="1.1rem">Applications</Text>
                <Text fontWeight="bold" fontSize="1.5rem">CHANGE ME</Text>
              </Flex>
            </Card>
            
            <Card 
              borderRadius="8px"
              padding="1.5rem"
              backgroundColor="#F8F9FA"
              width={{base: '100%', medium: '33%'}}
            >
              <Flex justifyContent="space-between" alignItems="center">
                <Text color="#647686" fontSize="1.1rem">CV Uploads</Text>
                <Text fontWeight="bold" fontSize="1.5rem">CHANGE ME</Text>
              </Flex>
            </Card>
            
            <Card 
              borderRadius="8px"
              padding="1.5rem"
              backgroundColor="#F8F9FA"
              width={{base: '100%', medium: '33%'}}
            >
              <Flex justifyContent="space-between" alignItems="center">
                <Text color="#647686" fontSize="1.1rem">Saved Jobs</Text>
                <Text fontWeight="bold" fontSize="1.5rem">CHANGE ME</Text>
              </Flex>
            </Card>
          </Flex>
        </Flex>
      </Card>
      
      {/* Two-column layout for Recommendations and Tips */}
      <Grid
        templateColumns={{
          base: "1fr",
          large: "2fr 1fr"
        }}
        gap="2rem"
      >
        {/* Recommended Internships */}
        <Card borderRadius="8px" padding="2rem">
          <Flex direction="column" gap="1.5rem">
            <Heading level={3}>Recommended Internships</Heading>
            
            <Flex direction="column" gap="1rem">
              {/* Internship 1 */}
              <Card borderRadius="8px" padding="1.5rem" backgroundColor="#F8F9FA">
                <Flex justifyContent="space-between" alignItems="center">
                  <Flex direction="column" gap="0.5rem">
                    <Heading level={4}>Data Science Intern</Heading>
                    <Text color="#647686">TechCorp UK • London</Text>
                  </Flex>
                  <Flex 
                    justifyContent="center"
                    alignItems="center"
                    backgroundColor="#FFFFFF"
                    width="50px"
                    height="50px"
                    borderRadius="50%"
                    border="2px solid #2ECC71"
                  >
                    <Text color="#2ECC71" fontWeight="bold">92%</Text>
                  </Flex>
                </Flex>
              </Card>
              
              {/* Internship 2 */}
              <Card borderRadius="8px" padding="1.5rem" backgroundColor="#F8F9FA">
                <Flex justifyContent="space-between" alignItems="center">
                  <Flex direction="column" gap="0.5rem">
                    <Heading level={4}>Software Engineering Intern</Heading>
                    <Text color="#647686">FinTech Solutions • Manchester</Text>
                  </Flex>
                  <Flex 
                    justifyContent="center"
                    alignItems="center"
                    backgroundColor="#FFFFFF"
                    width="50px"
                    height="50px"
                    borderRadius="50%"
                    border="2px solid #F39C12"
                  >
                    <Text color="#F39C12" fontWeight="bold">78%</Text>
                  </Flex>
                </Flex>
              </Card>
            </Flex>
          </Flex>
        </Card>
        
        {/* CV Tips */}
        <Card borderRadius="8px" padding="2rem">
          <Flex direction="column" gap="1.5rem">
            <Heading level={3}>CV Tips</Heading>
            
            <Flex direction="column" gap="1rem">
              {/* Tip 1 */}
              <Card borderRadius="8px" padding="1.5rem" backgroundColor="#EBF5FB">
                <Flex direction="column" gap="0.5rem">
                  <Text color="#3498DB" fontWeight="bold">Add skills summary</Text>
                  <Text color="#647686">+15% match improvement</Text>
                </Flex>
              </Card>
              
              {/* Tip 2 */}
              <Card borderRadius="8px" padding="1.5rem" backgroundColor="#EBF5FB">
                <Flex direction="column" gap="0.5rem">
                  <Text color="#3498DB" fontWeight="bold">Quantify achievements</Text>
                  <Text color="#647686">+10% match improvement</Text>
                </Flex>
              </Card>
              
              <Button
                variation="link"
                color="#3498DB"
                onClick={handleViewAllTips}
                width="100%"
                justifyContent="center"
                fontSize="1rem"
                fontWeight="bold"
                marginTop="0.5rem"
              >
                View All Tips
              </Button>
            </Flex>
          </Flex>
        </Card>
      </Grid>
    </View>
  );
};

export default HomePage;