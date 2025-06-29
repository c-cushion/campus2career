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
    <View style={{ position: 'relative', overflow: 'hidden', minHeight: '100vh' }}>
      {/* Full page animated background */}
      <View
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          zIndex: -1
        }}
      >
        {/* Animated bubbles covering entire background */}
        <View
          style={{
            position: 'absolute',
            top: '-100px',
            left: '-100px',
            width: '300px',
            height: '300px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.1)',
            animation: 'float 6s ease-in-out infinite'
          }}
        />
        <View
          style={{
            position: 'absolute',
            bottom: '-150px',
            right: '-150px',
            width: '400px',
            height: '400px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.08)',
            animation: 'float 8s ease-in-out infinite reverse'
          }}
        />
        <View
          style={{
            position: 'absolute',
            top: '40%',
            left: '10%',
            width: '250px',
            height: '250px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.06)',
            animation: 'float 10s ease-in-out infinite'
          }}
        />
        <View
          style={{
            position: 'absolute',
            bottom: '30%',
            right: '20%',
            width: '350px',
            height: '350px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.07)',
            animation: 'float 12s ease-in-out infinite reverse'
          }}
        />
        <View
          style={{
            position: 'absolute',
            top: '60%',
            right: '40%',
            width: '200px',
            height: '200px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.09)',
            animation: 'float 15s ease-in-out infinite'
          }}
        />
      </View>

      <View padding="2rem" style={{ position: 'relative', zIndex: 1 }}>
        <View maxWidth="1400px" margin="0 auto">
          {/* Welcome Card with dark semi-transparent background */}
          <Card 
            borderRadius="12px" 
            padding="2.5rem" 
            margin="0 0 2rem 0"
            style={{
              background: 'rgba(30, 35, 45, 0.85)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
            }}
          >
            <Flex justifyContent="space-between" alignItems="center">
              <Flex direction="column" gap="0.5rem">
                <Heading level={2} style={{ color: 'white' }}>
                  Welcome back, {userAttributes?.given_name || 'User'}!
                </Heading>
                <Text fontSize="1.1rem" style={{ color: 'rgba(255,255,255,0.8)' }}>
                  Your internship journey at a glance
                </Text>
              </Flex>
              
              <Card 
                borderRadius="12px"
                padding="1.5rem"
                backgroundColor="rgba(255,255,255,0.05)"
                width="320px"
                style={{ 
                  boxShadow: '0 5px 15px rgba(0,0,0,0.2)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255,255,255,0.1)'
                }}
              >
                <Flex direction="column" gap="1rem">
                  <Flex justifyContent="space-between" alignItems="center">
                    <Text fontWeight="bold" fontSize="1.1rem" color="white">Your ATS Score</Text>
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
                      backgroundColor="rgba(255,255,255,0.1)" 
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
                        <Text fontWeight="bold" fontSize="1.5rem" color="white">{currentScore}</Text>
                        <Text fontSize="1rem" color="rgba(255,255,255,0.7)">/100</Text>
                      </Flex>
                      <Button
                        variation="link"
                        onClick={handleImprove}
                        style={{ 
                          color: 'white',
                          fontWeight: 'bold',
                          fontSize: '1rem',
                          textDecoration: 'none',
                          padding: '0.5rem 1rem',
                          borderRadius: '6px',
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          transition: 'all 0.3s',
                          boxShadow: '0 3px 10px rgba(102, 126, 234, 0.3)'
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.transform = 'translateY(-2px)';
                          e.target.style.boxShadow = '0 5px 15px rgba(102, 126, 234, 0.4)';
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.transform = 'translateY(0)';
                          e.target.style.boxShadow = '0 3px 10px rgba(102, 126, 234, 0.3)';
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
          
          {/* Activity Card with dark theme */}
          <Card 
            borderRadius="12px" 
            padding="2rem" 
            margin="0 0 2rem 0"
            style={{ 
              background: 'rgba(30, 35, 45, 0.85)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
            }}
          >
            <Flex direction="column" gap="1.5rem">
              <Heading level={3} style={{ color: 'white' }}>Your Activity</Heading>
              
              <Grid 
                templateColumns={{base: '1fr', medium: 'repeat(3, 1fr)'}}
                gap="1rem"
              >
                <Card 
                  borderRadius="10px"
                  padding="1.5rem"
                  backgroundColor="rgba(52, 152, 219, 0.15)"
                  border="1px solid rgba(52, 152, 219, 0.3)"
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
                      <Text color="rgba(255,255,255,0.7)" fontSize="0.9rem">Applications</Text>
                      <Text fontWeight="bold" fontSize="2rem" color="white">{activityStats.applications}</Text>
                    </Flex>
                  </Flex>
                </Card>
                
                <Card 
                  borderRadius="10px"
                  padding="1.5rem"
                  backgroundColor="rgba(46, 204, 113, 0.15)"
                  border="1px solid rgba(46, 204, 113, 0.3)"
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
                      <Text color="rgba(255,255,255,0.7)" fontSize="0.9rem">CV Uploads</Text>
                      <Text fontWeight="bold" fontSize="2rem" color="white">{activityStats.cvUploads}</Text>
                    </Flex>
                  </Flex>
                </Card>
                
                <Card 
                  borderRadius="10px"
                  padding="1.5rem"
                  backgroundColor="rgba(243, 156, 18, 0.15)"
                  border="1px solid rgba(243, 156, 18, 0.3)"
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
                      <Text color="rgba(255,255,255,0.7)" fontSize="0.9rem">Saved Jobs</Text>
                      <Text fontWeight="bold" fontSize="2rem" color="white">{activityStats.savedJobs}</Text>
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
            {/* Recommended Internships with dark theme */}
            <Card 
              borderRadius="12px" 
              padding="2rem"
              style={{ 
                background: 'rgba(30, 35, 45, 0.85)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.1)',
                boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
              }}
            >
              <Flex direction="column" gap="1.5rem">
                <Flex justifyContent="space-between" alignItems="center">
                  <Heading level={3} style={{ color: 'white' }}>Recommended Internships</Heading>
                  <Button
                    variation="link"
                    onClick={handleViewInternships}
                    style={{
                      color: '#67b8ff',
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
                    backgroundColor="rgba(255,255,255,0.05)"
                    border="1px solid rgba(255,255,255,0.1)"
                    style={{ 
                      cursor: 'pointer', 
                      transition: 'all 0.2s',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                    onClick={handleViewInternships}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.1)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.2)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.05)';
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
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
                        <Heading level={4} style={{ color: 'white' }}>Data Science Intern</Heading>
                        <Flex alignItems="center" gap="0.5rem">
                          <Text color="rgba(255,255,255,0.7)">TechCorp UK</Text>
                          <Text color="rgba(255,255,255,0.7)">•</Text>
                          <Text color="rgba(255,255,255,0.7)">London</Text>
                        </Flex>
                      </Flex>
                      <Flex 
                        justifyContent="center"
                        alignItems="center"
                        backgroundColor="rgba(46, 204, 113, 0.15)"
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
                    backgroundColor="rgba(255,255,255,0.05)"
                    border="1px solid rgba(255,255,255,0.1)"
                    style={{ 
                      cursor: 'pointer', 
                      transition: 'all 0.2s',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                    onClick={handleViewInternships}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.1)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.2)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.05)';
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = 'none';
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
                        <Heading level={4} style={{ color: 'white' }}>Software Engineering Intern</Heading>
                        <Flex alignItems="center" gap="0.5rem">
                          <Text color="rgba(255,255,255,0.7)">FinTech Solutions</Text>
                          <Text color="rgba(255,255,255,0.7)">•</Text>
                          <Text color="rgba(255,255,255,0.7)">Manchester</Text>
                        </Flex>
                      </Flex>
                      <Flex 
                        justifyContent="center"
                        alignItems="center"
                        backgroundColor="rgba(243, 156, 18, 0.15)"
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
            
            {/* CV Tips with dark theme */}
            <Card 
              borderRadius="12px" 
              padding="2rem"
              style={{ 
                background: 'rgba(30, 35, 45, 0.85)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.1)',
                boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
              }}
            >
              <Flex direction="column" gap="1.5rem">
                <Heading level={3} style={{ color: 'white' }}>AI Feedback</Heading>
                
                <Flex direction="column" gap="1rem">
                  {/* Tip 1 */}
                  <Card 
                    borderRadius="10px" 
                    padding="1.5rem" 
                    backgroundColor="rgba(52, 152, 219, 0.15)"
                    border="1px solid rgba(52, 152, 219, 0.3)"
                    style={{ transition: 'transform 0.2s' }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateX(4px)';
                      e.currentTarget.style.backgroundColor = 'rgba(52, 152, 219, 0.25)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateX(0)';
                      e.currentTarget.style.backgroundColor = 'rgba(52, 152, 219, 0.15)';
                    }}
                  >
                    <Flex direction="column" gap="0.5rem">
                      <Flex alignItems="center" gap="0.5rem">
                        <Text fontSize="1.2rem">💡</Text>
                        <Text color="#67b8ff" fontWeight="bold">Add skills summary</Text>
                      </Flex>
                      <Text color="rgba(255,255,255,0.7)" fontSize="0.9rem">+15% match improvement</Text>
                    </Flex>
                  </Card>
                  
                  {/* Tip 2 */}
                  <Card 
                    borderRadius="10px" 
                    padding="1.5rem" 
                    backgroundColor="rgba(52, 152, 219, 0.15)"
                    border="1px solid rgba(52, 152, 219, 0.3)"
                    style={{ transition: 'transform 0.2s' }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateX(4px)';
                      e.currentTarget.style.backgroundColor = 'rgba(52, 152, 219, 0.25)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateX(0)';
                      e.currentTarget.style.backgroundColor = 'rgba(52, 152, 219, 0.15)';
                    }}
                  >
                    <Flex direction="column" gap="0.5rem">
                      <Flex alignItems="center" gap="0.5rem">
                        <Text fontSize="1.2rem">📊</Text>
                        <Text color="#67b8ff" fontWeight="bold">Quantify achievements</Text>
                      </Flex>
                      <Text color="rgba(255,255,255,0.7)" fontSize="0.9rem">+10% match improvement</Text>
                    </Flex>
                  </Card>
                  
                  <Button
                    variation="primary"
                    onClick={handleViewAllTips}
                    width="100%"
                    fontSize="1rem"
                    fontWeight="600"
                    marginTop="0.5rem"
                    style={{
                      borderRadius: '8px',
                      padding: '0.75rem',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      border: 'none',
                      color: 'white',
                      transition: 'all 0.3s',
                      boxShadow: '0 4px 15px rgba(102, 126, 234, 0.3)'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.transform = 'translateY(-2px)';
                      e.target.style.boxShadow = '0 6px 20px rgba(102, 126, 234, 0.4)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.transform = 'translateY(0)';
                      e.target.style.boxShadow = '0 4px 15px rgba(102, 126, 234, 0.3)';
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

      <style jsx>{`
        @keyframes float {
          0% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-30px);
          }
          100% {
            transform: translateY(0px);
          }
        }
      `}</style>
    </View>
  );
};

export default HomePage;