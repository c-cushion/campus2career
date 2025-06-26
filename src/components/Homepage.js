import React from 'react';
import { 
  Flex,
  View,
  Text,
  Heading,
  Button,
  Card,
  Grid,
  Icon
} from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import { useNavigate } from 'react-router-dom';

const HomePage = ({ userAttributes  }) => {
  const navigate = useNavigate();

  const handleImprove = () => {
    // Navigate to CV assistance page for improvement
    navigate('/CvAssistance');
  };

  const handleViewAllTips = () => {
    // Navigate to CV assistance page to see more tips
    navigate('/CvAssistance');
  };

  const handleViewInternships = () => {
    // Navigate to listings page
    navigate('/Listings');
  };

  // TODO: Replace these with actual data from your backend
  const activityStats = {
    applications: 0,
    cvUploads: 0,
    savedJobs: 0
  };

  const getScoreColor = (score) => {
    if (score >= 80) return '#2ECC71';
    if (score >= 60) return '#F39C12';
    return '#E74C3C';
  };

  const currentScore = 65;

  return (
    <View padding="2rem">
      <View maxWidth="1400px" margin="0 auto">
        {/* Welcome Card with gradient background */}
        <Card 
          borderRadius="12px" 
          padding="2.5rem" 
          margin="0 0 2rem 0"
          style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            boxShadow: '0 10px 20px rgba(0,0,0,0.1)'
          }}
        >
          <Flex justifyContent="space-between" alignItems="center">
            <Flex direction="column" gap="0.5rem">
              <Heading level={2} style={{ color: 'white' }}>
                Welcome back, {userAttributes?.given_name || 'User'}!
              </Heading>
              <Text fontSize="1.1rem" style={{ color: 'rgba(255,255,255,0.9)' }}>
                Your internship journey at a glance
              </Text>
            </Flex>
            
            <Card 
              borderRadius="12px"
              padding="1.5rem"
              backgroundColor="rgba(255,255,255,0.95)"
              width="320px"
              style={{ boxShadow: '0 5px 15px rgba(0,0,0,0.1)' }}
            >
              <Flex direction="column" gap="1rem">
                <Flex justifyContent="space-between" alignItems="center">
                  <Text fontWeight="bold" fontSize="1.1rem" color="#333">Your ATS Score</Text>
                  <View 
                    backgroundColor={getScoreColor(currentScore)}
                    padding="0.25rem 0.75rem"
                    borderRadius="20px"
                  >
                    <Text color="white" fontSize="0.8rem" fontWeight="bold">
                      {currentScore >= 80 ? 'Excellent' : currentScore >= 60 ? 'Good' : 'Needs Work'}
                    </Text>
                  </View>
                </Flex>
                <Flex direction="column" gap="0.5rem">
                  <View 
                    backgroundColor="#E0E0E0" 
                    height="12px" 
                    borderRadius="6px"
                    overflow="hidden"
                  >
                    <View 
                      backgroundColor={getScoreColor(currentScore)}
                      height="12px" 
                      width={`${currentScore}%`}
                      style={{
                        borderRadius: '6px',
                        transition: 'width 0.5s ease-in-out'
                      }}
                    />
                  </View>
                  <Flex justifyContent="space-between" alignItems="center">
                    <Flex alignItems="baseline" gap="0.25rem">
                      <Text fontWeight="bold" fontSize="1.5rem" color="#333">{currentScore}</Text>
                      <Text fontSize="1rem" color="#647686">/100</Text>
                    </Flex>
                    <Button
                      variation="link"
                      onClick={handleImprove}
                      style={{ 
                        color: '#3498DB',
                        fontWeight: 'bold',
                        fontSize: '1rem',
                        textDecoration: 'none',
                        padding: '0.5rem 1rem',
                        borderRadius: '6px',
                        backgroundColor: '#E3F2FD',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.backgroundColor = '#BBDEFB';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.backgroundColor = '#E3F2FD';
                      }}
                    >
                      Improve →
                    </Button>
                  </Flex>
                </Flex>
              </Flex>
            </Card>
          </Flex>
        </Card>
        
        {/* Activity Card with icons */}
        <Card 
          borderRadius="12px" 
          padding="2rem" 
          margin="0 0 2rem 0"
          style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
        >
          <Flex direction="column" gap="1.5rem">
            <Heading level={3}>Your Activity</Heading>
            
            <Grid 
              templateColumns={{base: '1fr', medium: 'repeat(3, 1fr)'}}
              gap="1rem"
            >
              <Card 
                borderRadius="10px"
                padding="1.5rem"
                backgroundColor="#F0F7FF"
                border="1px solid #E0E0E0"
                style={{ transition: 'transform 0.2s' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <Flex direction="column" gap="1rem" alignItems="center">
                  <View 
                    backgroundColor="#3498DB"
                    width="48px"
                    height="48px"
                    borderRadius="12px"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                  >
                    <Text fontSize="1.5rem">📝</Text>
                  </View>
                  <Flex direction="column" alignItems="center" gap="0.25rem">
                    <Text color="#647686" fontSize="0.9rem">Applications</Text>
                    <Text fontWeight="bold" fontSize="2rem" color="#333">{activityStats.applications}</Text>
                  </Flex>
                </Flex>
              </Card>
              
              <Card 
                borderRadius="10px"
                padding="1.5rem"
                backgroundColor="#F0FFF4"
                border="1px solid #E0E0E0"
                style={{ transition: 'transform 0.2s' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <Flex direction="column" gap="1rem" alignItems="center">
                  <View 
                    backgroundColor="#2ECC71"
                    width="48px"
                    height="48px"
                    borderRadius="12px"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                  >
                    <Text fontSize="1.5rem">📄</Text>
                  </View>
                  <Flex direction="column" alignItems="center" gap="0.25rem">
                    <Text color="#647686" fontSize="0.9rem">CV Uploads</Text>
                    <Text fontWeight="bold" fontSize="2rem" color="#333">{activityStats.cvUploads}</Text>
                  </Flex>
                </Flex>
              </Card>
              
              <Card 
                borderRadius="10px"
                padding="1.5rem"
                backgroundColor="#FFF9F0"
                border="1px solid #E0E0E0"
                style={{ transition: 'transform 0.2s' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <Flex direction="column" gap="1rem" alignItems="center">
                  <View 
                    backgroundColor="#F39C12"
                    width="48px"
                    height="48px"
                    borderRadius="12px"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                  >
                    <Text fontSize="1.5rem">⭐</Text>
                  </View>
                  <Flex direction="column" alignItems="center" gap="0.25rem">
                    <Text color="#647686" fontSize="0.9rem">Saved Jobs</Text>
                    <Text fontWeight="bold" fontSize="2rem" color="#333">{activityStats.savedJobs}</Text>
                  </Flex>
                </Flex>
              </Card>
            </Grid>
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
          {/* Recommended Internships with enhanced cards */}
          <Card 
            borderRadius="12px" 
            padding="2rem"
            style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
          >
            <Flex direction="column" gap="1.5rem">
              <Flex justifyContent="space-between" alignItems="center">
                <Heading level={3}>Recommended Internships</Heading>
                <Button
                  variation="link"
                  onClick={handleViewInternships}
                  style={{
                    color: '#3498DB',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                    textDecoration: 'none'
                  }}
                >
                  View All →
                </Button>
              </Flex>
              
              <Flex direction="column" gap="1rem">
                {/* Internship 1 */}
                <Card 
                  borderRadius="10px" 
                  padding="1.5rem" 
                  backgroundColor="#FFFFFF"
                  border="1px solid #E8E8E8"
                  style={{ 
                    cursor: 'pointer', 
                    transition: 'all 0.2s',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                  onClick={handleViewInternships}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.1)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = 'none';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <View 
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '4px',
                      height: '100%',
                      backgroundColor: '#2ECC71'
                    }}
                  />
                  <Flex justifyContent="space-between" alignItems="center">
                    <Flex direction="column" gap="0.5rem" marginLeft="0.5rem">
                      <Heading level={4}>Data Science Intern</Heading>
                      <Flex alignItems="center" gap="0.5rem">
                        <Text color="#647686">TechCorp UK</Text>
                        <Text color="#647686">•</Text>
                        <Text color="#647686">London</Text>
                      </Flex>
                    </Flex>
                    <Flex 
                      justifyContent="center"
                      alignItems="center"
                      backgroundColor="#F0FFF4"
                      width="60px"
                      height="60px"
                      borderRadius="50%"
                      border="2px solid #2ECC71"
                    >
                      <Text color="#2ECC71" fontWeight="bold" fontSize="1.1rem">92%</Text>
                    </Flex>
                  </Flex>
                </Card>
                
                {/* Internship 2 */}
                <Card 
                  borderRadius="10px" 
                  padding="1.5rem" 
                  backgroundColor="#FFFFFF"
                  border="1px solid #E8E8E8"
                  style={{ 
                    cursor: 'pointer', 
                    transition: 'all 0.2s',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                  onClick={handleViewInternships}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.1)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = 'none';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <View 
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '4px',
                      height: '100%',
                      backgroundColor: '#F39C12'
                    }}
                  />
                  <Flex justifyContent="space-between" alignItems="center">
                    <Flex direction="column" gap="0.5rem" marginLeft="0.5rem">
                      <Heading level={4}>Software Engineering Intern</Heading>
                      <Flex alignItems="center" gap="0.5rem">
                        <Text color="#647686">FinTech Solutions</Text>
                        <Text color="#647686">•</Text>
                        <Text color="#647686">Manchester</Text>
                      </Flex>
                    </Flex>
                    <Flex 
                      justifyContent="center"
                      alignItems="center"
                      backgroundColor="#FFF9F0"
                      width="60px"
                      height="60px"
                      borderRadius="50%"
                      border="2px solid #F39C12"
                    >
                      <Text color="#F39C12" fontWeight="bold" fontSize="1.1rem">78%</Text>
                    </Flex>
                  </Flex>
                </Card>
              </Flex>
            </Flex>
          </Card>
          
          {/* CV Tips with enhanced styling */}
          <Card 
            borderRadius="12px" 
            padding="2rem"
            style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
          >
            <Flex direction="column" gap="1.5rem">
              <Heading level={3}>CV Tips</Heading>
              
              <Flex direction="column" gap="1rem">
                {/* Tip 1 */}
                <Card 
                  borderRadius="10px" 
                  padding="1.5rem" 
                  backgroundColor="#E3F2FD"
                  border="1px solid #BBDEFB"
                  style={{ transition: 'transform 0.2s' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateX(4px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateX(0)';
                  }}
                >
                  <Flex direction="column" gap="0.5rem">
                    <Flex alignItems="center" gap="0.5rem">
                      <Text fontSize="1.2rem">💡</Text>
                      <Text color="#1976D2" fontWeight="bold">Add skills summary</Text>
                    </Flex>
                    <Text color="#647686" fontSize="0.9rem">+15% match improvement</Text>
                  </Flex>
                </Card>
                
                {/* Tip 2 */}
                <Card 
                  borderRadius="10px" 
                  padding="1.5rem" 
                  backgroundColor="#E3F2FD"
                  border="1px solid #BBDEFB"
                  style={{ transition: 'transform 0.2s' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateX(4px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateX(0)';
                  }}
                >
                  <Flex direction="column" gap="0.5rem">
                    <Flex alignItems="center" gap="0.5rem">
                      <Text fontSize="1.2rem">📊</Text>
                      <Text color="#1976D2" fontWeight="bold">Quantify achievements</Text>
                    </Flex>
                    <Text color="#647686" fontSize="0.9rem">+10% match improvement</Text>
                  </Flex>
                </Card>
                
                <Button
                  variation="primary"
                  onClick={handleViewAllTips}
                  width="100%"
                  backgroundColor="#3498DB"
                  fontSize="1rem"
                  fontWeight="600"
                  marginTop="0.5rem"
                  style={{
                    borderRadius: '8px',
                    padding: '0.75rem'
                  }}
                >
                  View All Tips
                </Button>
              </Flex>
            </Flex>
          </Card>
        </Grid>
      </View>
    </View>
  );
};

export default HomePage;