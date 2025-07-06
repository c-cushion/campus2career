import React, { useState, useEffect } from 'react';
import { 
  Flex,
  View,
  Text,
  Heading,
  Button,
  Card,
  Grid,
  Icon,
  Loader
} from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import { useNavigate } from 'react-router-dom';
import { fetchAuthSession, getCurrentUser } from 'aws-amplify/auth';
import { list } from 'aws-amplify/storage';
import awsConfig from '../aws-exports';

const HomePage = ({ userAttributes }) => {
  const navigate = useNavigate();
  const [currentUserId, setCurrentUserId] = useState(null);
  const [currentScore, setCurrentScore] = useState(0);
  const [loading, setLoading] = useState(true);
  const [cvFileName, setCvFileName] = useState(null);
  const [cvFeedback, setCvFeedback] = useState(null);
  const [fileCount, setFileCount] = useState(0);

  // Function to get user-specific localStorage key
  const getUserStorageKey = (baseKey) => {
    return currentUserId ? `${baseKey}_${currentUserId}` : baseKey;
  };
  
  // Function to format feedback text with proper line breaks
  const formatFeedbackText = (text) => {
    if (!text) return '';
    
    // First, handle different sentence endings
    let formatted = text
      .replace(/\. /g, '.\n\n')  // Period followed by space
      .replace(/\.\n/g, '.\n\n') // Period followed by newline
      .replace(/\n\n\n+/g, '\n\n') // Remove excessive newlines
      .trim();
    
    // Special handling for keywords section which might have different punctuation
    if (formatted.includes('keywords') || formatted.includes('Keywords')) {
      formatted = formatted
        .replace(/; /g, ';\n\n')  // Semicolon followed by space
        .replace(/: /g, ':\n\n')  // Colon followed by space (for lists)
        .replace(/\n\n\n+/g, '\n\n'); // Clean up excessive newlines
    }
    
    return formatted;
  };
  
  // Function to reset to default state when no CV is available
  const resetToDefaults = () => {
    setCurrentScore(0);
    setCvFileName(null);
    setCvFeedback(null);
    // Clear localStorage
    if (currentUserId) {
      localStorage.removeItem(getUserStorageKey('cv_latest_feedback'));
    }
  };
  
  // Function to load user-specific data from localStorage
  const loadUserData = () => {
    if (!currentUserId) return;
    
    try {
      const savedFeedback = localStorage.getItem(getUserStorageKey('cv_latest_feedback'));
      if (savedFeedback) {
        const feedback = JSON.parse(savedFeedback);
        // Verify the feedback is still valid (has a score)
        if (feedback.score > 0) {
          setCurrentScore(feedback.score || 0);
          setCvFileName(feedback.fileName || null);
          setCvFeedback(feedback);
        } else {
          // Invalid feedback, reset to defaults
          resetToDefaults();
        }
      } else {
        resetToDefaults();
      }
    } catch (e) {
      console.error('Error loading user data:', e);
      resetToDefaults();
    }
  };

  // Function to fetch actual file count from S3
  const fetchFileCount = async () => {
    try {
      const result = await list({
        options: {
          accessLevel: 'private'
        }
      });
      
      const count = result.items ? result.items.length : 0;
      setFileCount(count);
      console.log(`File count updated: ${count}`);
    } catch (error) {
      console.error('Error fetching file count:', error);
      setFileCount(0);
    }
  };

  // Get current user and set up user-specific data
  useEffect(() => {
    const getCurrentUserData = async () => {
      try {
        const user = await getCurrentUser();
        setCurrentUserId(user.userId);
      } catch (error) {
        console.error('Error getting current user:', error);
        setLoading(false);
      }
    };
    
    getCurrentUserData();
  }, []);

  // Load user data when currentUserId changes
  useEffect(() => {
    if (currentUserId) {
      // First check if we have any valid feedback
      const savedFeedback = localStorage.getItem(getUserStorageKey('cv_latest_feedback'));
      if (savedFeedback) {
        try {
          const feedback = JSON.parse(savedFeedback);
          // Only use saved feedback if it has a valid score
          if (feedback.score > 0) {
            loadUserData();
          } else {
            resetToDefaults();
          }
        } catch (e) {
          resetToDefaults();
        }
      } else {
        // No saved feedback, reset to defaults
        resetToDefaults();
      }
      
      // Then fetch the latest from API and file count
      fetchLatestCVScore();
      fetchFileCount();
    }
  }, [currentUserId]);

  // Listen for storage changes (when data is updated in CvAssistance)
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === getUserStorageKey('cv_latest_feedback') && currentUserId) {
        // Reload user data when localStorage changes
        loadUserData();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    // Also listen for custom event for same-tab updates
    const handleFeedbackUpdate = () => {
      if (currentUserId) {
        loadUserData();
        fetchFileCount(); // Update file count when files change
      }
    };
    
    window.addEventListener('cvFeedbackUpdated', handleFeedbackUpdate);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('cvFeedbackUpdated', handleFeedbackUpdate);
    };
  }, [currentUserId]);

  // Fetch latest CV analysis result
  const fetchLatestCVScore = async () => {
    try {
      setLoading(true);
      
      // Get auth session and token
      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken;
      
      if (!idToken) {
        console.log('No authentication token available');
        // Don't reset if we have valid local data
        const savedFeedback = localStorage.getItem(getUserStorageKey('cv_latest_feedback'));
        if (!savedFeedback) {
          resetToDefaults();
        }
        setLoading(false);
        return;
      }
      
      // Find API config
      const apiConfig = awsConfig.aws_cloud_logic_custom.find(
        api => api.name === 'cv_analysis_results'
      );
      
      if (!apiConfig) {
        console.log('CV analysis results API not configured');
        // Don't reset if we have valid local data
        const savedFeedback = localStorage.getItem(getUserStorageKey('cv_latest_feedback'));
        if (!savedFeedback) {
          resetToDefaults();
        }
        setLoading(false);
        return;
      }
      
      // Get latest result - this should be user-specific on the backend
      const apiEndpoint = `${apiConfig.endpoint}/results?latest=true`;
      
      const response = await fetch(apiEndpoint, {
        method: 'GET',
        headers: {
          'Authorization': idToken.toString(),
          'Content-Type': 'application/json',
        }
      });
      
      if (!response.ok) {
        if (response.status === 404 || response.status === 401) {
          // No CV analysis found - only reset if we don't have local data
          console.log('No CV analysis found from API');
          const savedFeedback = localStorage.getItem(getUserStorageKey('cv_latest_feedback'));
          if (!savedFeedback) {
            resetToDefaults();
          }
          setLoading(false);
          return;
        }
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.success && data.results && data.results.score > 0) {
        const feedbackData = {
          ...data.results.feedback,
          score: data.results.score || 0,
          fileName: data.results.fileName || null
        };
        
        setCurrentScore(data.results.score || 0);
        setCvFileName(data.results.fileName || null);
        setCvFeedback(feedbackData);
        
        // Save to user-specific localStorage
        if (currentUserId) {
          localStorage.setItem(getUserStorageKey('cv_latest_feedback'), JSON.stringify(feedbackData));
        }
      } else {
        // No valid results from API - check if we have local data
        console.log('No valid results from API');
        const savedFeedback = localStorage.getItem(getUserStorageKey('cv_latest_feedback'));
        if (!savedFeedback) {
          resetToDefaults();
        }
      }
      
    } catch (err) {
      console.error('Error fetching CV score:', err);
      // On error, keep existing local data if available
      const savedFeedback = localStorage.getItem(getUserStorageKey('cv_latest_feedback'));
      if (!savedFeedback) {
        resetToDefaults();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleImprove = () => {
    navigate('/CvAssistance');
  };

  const handleViewAllTips = () => {
    navigate('/CvAssistance');
  };

  const handleViewInternships = () => {
    navigate('/Listings');
  };

  // Updated to use actual file count instead of boolean check
  const activityStats = {
    applications: 0,
    cvUploads: fileCount,
    savedJobs: 0
  };

  const getScoreColor = (score) => {
    if (score >= 80) return '#2ECC71';
    if (score >= 60) return '#F39C12';
    return '#E74C3C';
  };

  const getScoreLabel = (score) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score > 0) return 'Needs Work';
    return 'No CV Uploaded';
  };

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
                      backgroundColor={currentScore > 0 ? getScoreColor(currentScore) : '#667eea'}
                      padding="0.25rem 0.75rem"
                      borderRadius="20px"
                    >
                      <Text color="white" fontSize="0.8rem" fontWeight="bold">
                        {getScoreLabel(currentScore)}
                      </Text>
                    </View>
                  </Flex>
                  
                  {loading && !cvFeedback ? (
                    <Flex justifyContent="center" alignItems="center" height="60px">
                      <Loader size="large" />
                    </Flex>
                  ) : (
                    <Flex direction="column" gap="0.5rem">
                      <View 
                        backgroundColor="rgba(255,255,255,0.1)" 
                        height="12px" 
                        borderRadius="6px"
                        overflow="hidden"
                      >
                        <View 
                          backgroundColor={currentScore > 0 ? getScoreColor(currentScore) : 'rgba(255,255,255,0.1)'}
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
                          {currentScore > 0 ? 'Improve →' : 'Upload CV →'}
                        </Button>
                      </Flex>
                    </Flex>
                  )}
                  
                  {cvFileName && (
                    <Text fontSize="0.8rem" color="rgba(255,255,255,0.6)" textAlign="center">
                      Last analysed: {cvFileName}
                    </Text>
                  )}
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
              large: "1fr 2fr"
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
                      color: 'white',
                      fontWeight: 'bold',
                      fontSize: '0.9rem',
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
                  {loading && !cvFeedback ? (
                    <Flex justifyContent="center" alignItems="center" height="120px">
                      <Loader size="large" />
                    </Flex>
                  ) : cvFeedback && (cvFeedback.structure || cvFeedback.content || cvFeedback.keywords) ? (
                    <>
                      {/* Structure Feedback */}
                      <Card 
                        borderRadius="10px" 
                        padding="1.5rem" 
                        backgroundColor="rgba(52, 152, 219, 0.15)"
                        border="1px solid rgba(52, 152, 219, 0.3)"
                        style={{ transition: 'transform 0.2s', cursor: 'pointer' }}
                        onClick={handleViewAllTips}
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
                          <Flex alignItems="center" gap="0.5rem" justifyContent="center">
                            <Text fontSize="1.2rem">📋</Text>
                            <Text color="#67b8ff" fontWeight="bold">Structure:</Text>
                          </Flex>
                          <Text 
                            color="rgba(255,255,255,0.7)" 
                            fontSize="0.9rem"
                            style={{
                              whiteSpace: 'pre-line',
                              textAlign: 'center',
                              lineHeight: '1.5'
                            }}
                          >
                            {formatFeedbackText(cvFeedback.structure || 'Your CV structure will be analysed...')}
                          </Text>
                        </Flex>
                      </Card>
                      
                      {/* Content Feedback */}
                      <Card 
                        borderRadius="10px" 
                        padding="1.5rem" 
                        backgroundColor="rgba(52, 152, 219, 0.15)"
                        border="1px solid rgba(52, 152, 219, 0.3)"
                        style={{ transition: 'transform 0.2s', cursor: 'pointer' }}
                        onClick={handleViewAllTips}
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
                          <Flex alignItems="center" gap="0.5rem" justifyContent="center">
                            <Text fontSize="1.2rem">📝</Text>
                            <Text color="#67b8ff" fontWeight="bold">Content:</Text>
                          </Flex>
                          <Text 
                            color="rgba(255,255,255,0.7)" 
                            fontSize="0.9rem"
                            style={{
                              whiteSpace: 'pre-line',
                              textAlign: 'center',
                              lineHeight: '1.5'
                            }}
                          >
                            {formatFeedbackText(cvFeedback.content || 'Content quality assessment will appear here...')}
                          </Text>
                        </Flex>
                      </Card>
                      
                      {/* Keywords Feedback */}
                      <Card 
                        borderRadius="10px" 
                        padding="1.5rem" 
                        backgroundColor="rgba(52, 152, 219, 0.15)"
                        border="1px solid rgba(52, 152, 219, 0.3)"
                        style={{ transition: 'transform 0.2s', cursor: 'pointer' }}
                        onClick={handleViewAllTips}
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
                          <Flex alignItems="center" gap="0.5rem" justifyContent="center">
                            <Text fontSize="1.2rem">🔍</Text>
                            <Text color="#67b8ff" fontWeight="bold">Keywords:</Text>
                          </Flex>
                          <Text 
                            color="rgba(255,255,255,0.7)" 
                            fontSize="0.9rem"
                            style={{
                              whiteSpace: 'pre-line',
                              textAlign: 'center',
                              lineHeight: '1.5'
                            }}
                          >
                            {formatFeedbackText(cvFeedback.keywords || 'Industry keywords and ATS optimisation tips...')}
                          </Text>
                        </Flex>
                      </Card>
                    </>
                  ) : (
                    <>
                      {/* Default tips when no CV analysis available */}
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
                          <Flex alignItems="center" gap="0.5rem" justifyContent="center">
                            <Text fontSize="1.2rem">💡</Text>
                            <Text color="#67b8ff" fontWeight="bold">Upload your CV</Text>
                          </Flex>
                          <Text color="rgba(255,255,255,0.7)" fontSize="0.9rem" style={{ textAlign: 'center' }}>Get personalised AI feedback on structure, content, and keywords</Text>
                        </Flex>
                      </Card>
                      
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
                          <Flex alignItems="center" gap="0.5rem" justifyContent="center">
                            <Text fontSize="1.2rem">📊</Text>
                            <Text color="#67b8ff" fontWeight="bold">ATS Optimisation</Text>
                          </Flex>
                          <Text color="rgba(255,255,255,0.7)" fontSize="0.9rem" style={{ textAlign: 'center' }}>Improve your CV's compatibility with Applicant Tracking Systems</Text>
                        </Flex>
                      </Card>
                      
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
                          <Flex alignItems="center" gap="0.5rem" justifyContent="center">
                            <Text fontSize="1.2rem">🎯</Text>
                            <Text color="#67b8ff" fontWeight="bold">Industry Keywords</Text>
                          </Flex>
                          <Text color="rgba(255,255,255,0.7)" fontSize="0.9rem" style={{ textAlign: 'center' }}>Match your CV with industry-specific requirements</Text>
                        </Flex>
                      </Card>
                    </>
                  )}
                  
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
                    {cvFeedback ? 'Upload & Get New Analysis' : 'Upload CV & Get Analysis'}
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