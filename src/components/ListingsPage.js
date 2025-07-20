import React, { useState, useEffect } from 'react';
import { 
  Flex,
  View,
  Text,
  Heading,
  Button,
  Card,
  SelectField,
  SearchField,
  Badge,
  Loader,
  Alert
} from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import { fetchAuthSession } from 'aws-amplify/auth';
import awsConfig from '../aws-exports';

const InternshipListings = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIndustry, setSelectedIndustry] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [sortBy, setSortBy] = useState('relevance');
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch internships from API
  useEffect(() => {
    fetchInternships();
  }, []);

  const fetchInternships = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get the current auth session to ensure we have valid credentials
      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken;
      
      if (!idToken) {
        throw new Error('No authentication token available');
      }

      // Find the API endpoint configuration
      const apiConfig = awsConfig.aws_cloud_logic_custom.find(
        api => api.name === 'get_intership_data'
      );
      
      if (!apiConfig) {
        throw new Error('API get_intership_data not found in aws-exports configuration');
      }

      // Construct the full API endpoint URL
      const apiEndpoint = `${apiConfig.endpoint}/get_internship_data`;
      
      console.log('Calling API endpoint:', apiEndpoint);

      // Make the fetch request directly (like in CV Assistance page)
      const response = await fetch(apiEndpoint, {
        method: 'GET',
        headers: {
          'Authorization': idToken.toString(),
          'Content-Type': 'application/json',
        }
      });

      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || `Request failed with status: ${response.status}`);
      }

      const responseData = await response.json();
      console.log('Response data:', responseData);
      
      if (responseData.success && responseData.results && responseData.results.jobs) {
        // Transform the API data to match our component's expected format
        const transformedInternships = responseData.results.jobs.map((job, index) => ({
          id: job.jobId,
          title: job.title,
          company: job.company,
          location: job.location.city || job.location.display,
          locationType: job.is_remote ? 'Remote' : 'On-site',
          salary: job.salary.display || `£${job.salary.min || 'N/A'}-${job.salary.max || 'N/A'}/${job.salary.period || 'hour'}`,
          matchScore: Math.floor(Math.random() * 40) + 60, // Random score for now
          postedDays: calculateDaysAgo(job.posted_date),
          industry: job.category || 'General',
          description: job.description,
          requirements: job.requirements,
          apply_url: job.apply_url,
          source: job.source,
          raw: job // Keep the raw data for debugging
        }));

        console.log('Transformed internships:', transformedInternships);
        setInternships(transformedInternships);
      } else {
        console.error('Invalid response structure:', responseData);
        throw new Error('Invalid response format');
      }
    } catch (err) {
      console.error('Error fetching internships:', err);
      // More specific error messages
      if (err.message?.includes('Unauthorized') || err.message?.includes('401')) {
        setError('Authentication failed. Please log in again.');
      } else if (err.message?.includes('Network')) {
        setError('Network error. Please check your connection.');
      } else {
        setError('Failed to load internships. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Calculate days ago from posted date
  const calculateDaysAgo = (dateString) => {
    if (!dateString) return 0;
    const postedDate = new Date(dateString);
    const today = new Date();
    const diffTime = Math.abs(today - postedDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  // Filter internships based on search and filters
  const filteredInternships = internships.filter(internship => {
    const matchesSearch = internship.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         internship.company.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesIndustry = selectedIndustry === 'all' || internship.industry === selectedIndustry;
    const matchesLocation = selectedLocation === 'all' || internship.location === selectedLocation;
    
    return matchesSearch && matchesIndustry && matchesLocation;
  });

  // Sort internships
  const sortedInternships = [...filteredInternships].sort((a, b) => {
    if (sortBy === 'relevance') {
      return b.matchScore - a.matchScore;
    } else if (sortBy === 'recent') {
      return a.postedDays - b.postedDays;
    }
    return 0;
  });

  // Get unique locations from fetched data
  const uniqueLocations = [...new Set(internships.map(job => job.location))].sort();
  
  // Get unique industries from fetched data
  const uniqueIndustries = [...new Set(internships.map(job => job.industry))].sort();

  const getMatchScoreColor = (score) => {
    if (score >= 80) return '#2ECC71';
    if (score >= 60) return '#F39C12';
    return '#E74C3C';
  };

  const getPostedText = (days) => {
    if (days === 0) return 'Posted today';
    if (days === 1) return 'Posted 1d ago';
    return `Posted ${days}d ago`;
  };

  const handleApply = (internship) => {
    if (internship.apply_url) {
      window.open(internship.apply_url, '_blank', 'noopener,noreferrer');
    } else {
      console.log(`No apply URL for ${internship.title} at ${internship.company}`);
    }
  };

  const handleRetry = () => {
    fetchInternships();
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
        {/* Loading State */}
        {loading && (
          <Card 
            borderRadius="12px" 
            padding="3rem"
            style={{
              background: 'rgba(30, 35, 45, 0.85)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
              textAlign: 'center',
              maxWidth: '500px',
              margin: '0 auto'
            }}
          >
            <Flex direction="column" alignItems="center" gap="1rem">
              <Loader size="large" />
              <Text fontSize="1.1rem" color="rgba(255,255,255,0.8)">Loading internships...</Text>
            </Flex>
          </Card>
        )}

        {/* Error State */}
        {error && !loading && (
          <Card 
            borderRadius="12px" 
            padding="2rem"
            style={{
              background: 'rgba(30, 35, 45, 0.85)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
              maxWidth: '500px',
              margin: '0 auto'
            }}
          >
            <Alert 
              variation="error"
              style={{ borderRadius: '8px', marginBottom: '1rem' }}
            >
              {error}
            </Alert>
            <Flex justifyContent="center">
              <Button 
                onClick={handleRetry}
                style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  border: 'none',
                  color: 'white',
                  borderRadius: '8px',
                  padding: '0.75rem 2rem',
                  fontSize: '1rem',
                  fontWeight: '600'
                }}
              >
                Retry
              </Button>
            </Flex>
          </Card>
        )}

        {/* Main Content - Only show when loaded and no error */}
        {!loading && !error && (
          <>
            {/* Search and Filter Section */}
            <Card 
              borderRadius="12px" 
              padding="2rem" 
              marginBottom="2rem"
              style={{
                background: 'rgba(30, 35, 45, 0.85)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.1)',
                boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
              }}
            >
              <Flex 
                direction={{ base: 'column', large: 'row' }} 
                gap="1rem"
                alignItems="flex-end"
              >
                <View flex="1">
                  <SearchField
                    label=""
                    placeholder="Search internships..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    size="large"
                    style={{ 
                      backgroundColor: 'rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      border: '2px solid rgba(102, 126, 234, 0.3)',
                      color: 'white'
                    }}
                  />
                </View>
                
                <SelectField
                  label=""
                  value={selectedIndustry}
                  onChange={(e) => setSelectedIndustry(e.target.value)}
                  size="large"
                  className="custom-select"
                  style={{ 
                    minWidth: '150px',
                    backgroundColor: 'rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    border: '2px solid rgba(102, 126, 234, 0.3)',
                    cursor: 'pointer',
                    color: 'white'
                  }}
                >
                  <option value="all">All Industries</option>
                  {uniqueIndustries.map(industry => (
                    <option key={industry} value={industry}>{industry}</option>
                  ))}
                </SelectField>
                
                <SelectField
                  label=""
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  size="large"
                  className="custom-select"
                  style={{ 
                    minWidth: '150px',
                    backgroundColor: 'rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    border: '2px solid rgba(102, 126, 234, 0.3)',
                    cursor: 'pointer',
                    color: 'white'
                  }}
                >
                  <option value="all">All Locations</option>
                  {uniqueLocations.map(location => (
                    <option key={location} value={location}>{location}</option>
                  ))}
                </SelectField>
              </Flex>
            </Card>

            {/* Results Count and Sort */}
            <Flex justifyContent="space-between" alignItems="center" marginBottom="1.5rem">
              <Heading level={3} style={{ color: 'white' }}>{sortedInternships.length} Internships Found</Heading>
              
              <Card
                borderRadius="8px"
                padding="0.5rem 1rem"
                style={{
                  background: 'rgba(30, 35, 45, 0.85)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
                }}
              >
                <Flex alignItems="center" gap="0.75rem">
                  <Text color="rgba(255,255,255,0.8)" fontWeight="600">Sort by:</Text>
                  <Button
                    variation={sortBy === 'relevance' ? 'primary' : 'link'}
                    onClick={() => setSortBy('relevance')}
                    size="small"
                    style={{ 
                      color: sortBy === 'relevance' ? 'white' : 'rgba(255,255,255,0.6)',
                      backgroundColor: sortBy === 'relevance' ? 'rgba(102, 126, 234, 0.3)' : 'transparent',
                      border: sortBy === 'relevance' ? '1px solid rgba(102, 126, 234, 0.5)' : 'none',
                      textDecoration: 'none',
                      fontWeight: sortBy === 'relevance' ? 'bold' : 'normal',
                      borderRadius: '6px',
                      padding: '0.25rem 0.75rem',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      if (sortBy !== 'relevance') {
                        e.target.style.backgroundColor = 'rgba(255,255,255,0.1)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (sortBy !== 'relevance') {
                        e.target.style.backgroundColor = 'transparent';
                      }
                    }}
                  >
                    Relevance
                  </Button>
                  <Text color="rgba(255,255,255,0.3)">|</Text>
                  <Button
                    variation={sortBy === 'recent' ? 'primary' : 'link'}
                    onClick={() => setSortBy('recent')}
                    size="small"
                    style={{ 
                      color: sortBy === 'recent' ? 'white' : 'rgba(255,255,255,0.6)',
                      backgroundColor: sortBy === 'recent' ? 'rgba(102, 126, 234, 0.3)' : 'transparent',
                      border: sortBy === 'recent' ? '1px solid rgba(102, 126, 234, 0.5)' : 'none',
                      textDecoration: 'none',
                      fontWeight: sortBy === 'recent' ? 'bold' : 'normal',
                      borderRadius: '6px',
                      padding: '0.25rem 0.75rem',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      if (sortBy !== 'recent') {
                        e.target.style.backgroundColor = 'rgba(255,255,255,0.1)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (sortBy !== 'recent') {
                        e.target.style.backgroundColor = 'transparent';
                      }
                    }}
                  >
                    Most Recent
                  </Button>
                </Flex>
              </Card>
            </Flex>

            {/* Internship Listings */}
            <Flex direction="column" gap="1rem">
              {sortedInternships.map((internship) => (
                <Card 
                  key={internship.id} 
                  borderRadius="12px" 
                  padding="1.5rem"
                  style={{
                    background: 'rgba(30, 35, 45, 0.85)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
                    transition: 'all 0.3s',
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 15px 40px rgba(0,0,0,0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 10px 30px rgba(0,0,0,0.3)';
                  }}
                >
                  {/* Match score indicator bar */}
                  <View 
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '4px',
                      height: '100%',
                      backgroundColor: getMatchScoreColor(internship.matchScore)
                    }}
                  />
                  
                  <Flex alignItems="center" gap="1.5rem">
                    {/* Company Logo Placeholder */}
                    <View
                      backgroundColor="rgba(255,255,255,0.1)"
                      width="80px"
                      height="80px"
                      borderRadius="8px"
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                      flexShrink="0"
                      border="1px solid rgba(255,255,255,0.2)"
                    >
                      <Text color="rgba(255,255,255,0.5)" fontSize="0.875rem" fontWeight="bold">
                        {internship.company.substring(0, 3).toUpperCase()}
                      </Text>
                    </View>

                    {/* Job Details */}
                    <Flex direction="column" gap="0.5rem" flex="1">
                      <Heading level={4} fontSize="1.25rem" style={{ color: 'white' }}>
                        {internship.title}
                      </Heading>
                      <Text fontSize="1rem" color="rgba(255,255,255,0.9)">
                        {internship.company}
                      </Text>
                      <Flex gap="0.5rem" alignItems="center" flexWrap="wrap">
                        <Text color="rgba(255,255,255,0.7)" fontSize="0.9rem">
                          {internship.location} ({internship.locationType})
                        </Text>
                        <Text color="rgba(255,255,255,0.5)">•</Text>
                        <Text color="rgba(255,255,255,0.7)" fontSize="0.9rem">
                          {internship.salary}
                        </Text>
                        <Text color="rgba(255,255,255,0.5)">•</Text>
                        <Text color="rgba(255,255,255,0.7)" fontSize="0.9rem">
                          {getPostedText(internship.postedDays)}
                        </Text>
                      </Flex>
                      <Badge 
                        size="small"
                        style={{
                          backgroundColor: 'rgba(102, 126, 234, 0.2)',
                          color: 'rgba(255,255,255,0.8)',
                          border: '1px solid rgba(102, 126, 234, 0.3)',
                          fontSize: '0.75rem',
                          width: 'fit-content'
                        }}
                      >
                        Source: {internship.source}
                      </Badge>
                    </Flex>

                    {/* Match Score */}
                    <Flex 
                      justifyContent="center"
                      alignItems="center"
                      backgroundColor={`${getMatchScoreColor(internship.matchScore)}15`}
                      width="60px"
                      height="60px"
                      borderRadius="50%"
                      border={`2px solid ${getMatchScoreColor(internship.matchScore)}`}
                      flexDirection="column"
                      flexShrink="0"
                    >
                      <Text 
                        fontSize="1.25rem" 
                        fontWeight="bold" 
                        color={getMatchScoreColor(internship.matchScore)}
                      >
                        {internship.matchScore}%
                      </Text>
                    </Flex>

                    {/* Apply Button */}
                    <Button
                      variation="primary"
                      size="large"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleApply(internship);
                      }}
                      style={{
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        border: 'none',
                        minWidth: '120px',
                        fontSize: '1rem',
                        fontWeight: '600',
                        color: 'white',
                        borderRadius: '8px',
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
                      Apply Now
                    </Button>
                  </Flex>
                </Card>
              ))}
            </Flex>

            {/* Empty State */}
            {sortedInternships.length === 0 && (
              <Card 
                borderRadius="12px" 
                padding="3rem"
                textAlign="center"
                style={{
                  background: 'rgba(30, 35, 45, 0.85)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
                }}
              >
                <Heading level={4} marginBottom="1rem" style={{ color: 'white' }}>No internships found</Heading>
                <Text color="rgba(255,255,255,0.7)">
                  Try adjusting your search filters or browse all available internships
                </Text>
              </Card>
            )}
          </>
        )}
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
        
        /* Hide the built-in search button in SearchField */
        .amplify-searchfield__search-button,
        .amplify-searchfield button,
        .amplify-searchfield__search,
        button[type="submit"] {
          display: none !important;
          visibility: hidden !important;
          width: 0 !important;
          height: 0 !important;
          padding: 0 !important;
          margin: 0 !important;
          border: none !important;
        }
        
        /* Remove any default Amplify SearchField styling */
        .amplify-searchfield {
          background: transparent !important;
        }
        
        .amplify-searchfield__input {
          background-color: rgba(255,255,255,0.1) !important;
          border: 2px solid rgba(102, 126, 234, 0.3) !important;
          border-radius: 12px !important;
          color: white !important;
          padding-right: 1rem !important;
        }
        
        /* Hide any search icons */
        .amplify-searchfield svg,
        .amplify-searchfield__search-icon {
          display: none !important;
        }
        
        /* Custom dropdown styling */
        .custom-select option {
          background-color: rgba(30, 35, 45, 0.95);
          color: white;
          padding: 0.5rem;
          border: 2px solid rgba(102, 126, 234, 0.3);
        }
        
        .custom-select option:hover,
        .custom-select option:focus {
          background-color: rgba(102, 126, 234, 0.2);
          outline: none;
        }
        
        /* Style the dropdown container */
        select.custom-select {
          -webkit-appearance: none;
          -moz-appearance: none;
          appearance: none;
        }
        
        /* For Firefox */
        @-moz-document url-prefix() {
          .custom-select {
            background-color: rgba(255,255,255,0.1) !important;
          }
          .custom-select option {
            background-color: rgba(30, 35, 45, 0.95) !important;
            border-radius: 8px !important;
          }
        }
        
        /* Search field placeholder color */
        input[type="search"]::placeholder {
          color: rgba(255, 255, 255, 0.5);
        }
        
        /* Search field text color */
        input[type="search"] {
          color: white;
        }
      `}</style>
    </View>
  );
};

export default InternshipListings;