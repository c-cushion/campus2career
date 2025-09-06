// components/ListingsDisplay.js
import React, { useState, useEffect } from 'react';
import DOMPurify from 'dompurify';
import { 
  Flex,
  View,
  Text,
  Heading,
  Button,
  Card,
  Badge,
  Loader
} from '@aws-amplify/ui-react';
import { getCurrentUser, fetchAuthSession } from 'aws-amplify/auth';
import { useNavigate } from 'react-router-dom';
import awsConfig from '../aws-exports';

const ListingsDisplay = ({
  // Display variant
  variant = 'full', // 'full' for listings page, 'compact' for homepage
  
  // Data props (for full variant)
  sortedInternships = [],
  startIndex = 0,
  endIndex = 10,
  sortBy = 'relevance',
  setSortBy,
  itemsPerPage = 10,
  currentPage = 1,
  setCurrentPage,
  
  // Handlers (for full variant)
  handleInternshipClick,
  toggleSaveListing,
  isSaved,
  compatMap = {},
  
  // For compact variant
  maxItems = 5,
  showPagination = true,
  showSorting = true,
  showFilters = true
}) => {
  const navigate = useNavigate();
  const [currentUserId, setCurrentUserId] = useState(null);
  const [compatibleJobs, setCompatibleJobs] = useState([]);
  const [cvInfo, setCvInfo] = useState(null);
  const [loading, setLoading] = useState(variant === 'compact');

  const getScoreColor = (score) => {
    if (score >= 80) return '#2ECC71';
    if (score >= 60) return '#F39C12';
    if (score >= 40) return '#E67E22';
    return '#E74C3C';
  };

  // Get current user
  useEffect(() => {
    getCurrentUser()
      .then(user => setCurrentUserId(user.userId))
      .catch(() => setCurrentUserId(null));
  }, []);

  // Load compatible jobs from API (no caching)
  useEffect(() => {
    if (variant !== 'compact' || !currentUserId) return;

    const loadCompatibleJobs = async () => {
      try {
        setLoading(true);
        
        const session = await fetchAuthSession();
        const idToken = session.tokens?.idToken;
        
        if (!idToken) {
          console.log('No authentication token available');
          setLoading(false);
          return;
        }
        
        // Use the user_stats API to get top scored jobs
        const apiConfig = awsConfig.aws_cloud_logic_custom.find(
          api => api.name === 'user_stats'
        );
        
        if (!apiConfig) {
          console.log('User stats API not configured');
          setLoading(false);
          return;
        }
        
        const apiEndpoint = `${apiConfig.endpoint}/user-stats`;
        
        const response = await fetch(apiEndpoint, {
          method: 'GET',
          headers: {
            'Authorization': idToken.toString(),
            'Content-Type': 'application/json'
          }
        });
        
        if (!response.ok) {
          console.log('Failed to fetch compatible jobs');
          setLoading(false);
          return;
        }
        
        const data = await response.json();
        
        // Extract compatible jobs from the cvAnalysis.topScored field
        if (data.cvAnalysis && Array.isArray(data.cvAnalysis.topScored)) {
          // Transform the data to match the expected format
          const transformedJobs = data.cvAnalysis.topScored
            .slice(0, maxItems)
            .map(job => ({
              id: job.analysisId,
              title: job.jobTitle || 'Position',
              company: job.company || 'Company',
              location: job.location || 'Location not specified',
              score: job.score || 0,
              isSaved: job.isSaved || false
            }));
          
          setCompatibleJobs(transformedJobs);
        }
        
        // Get CV info from latest analysis
        const cvApiConfig = awsConfig.aws_cloud_logic_custom.find(
          api => api.name === 'cv_analysis_results'
        );
        
        if (cvApiConfig) {
          const cvEndpoint = `${cvApiConfig.endpoint}/results?latest=true`;
          
          const cvResponse = await fetch(cvEndpoint, {
            method: 'GET',
            headers: {
              'Authorization': idToken.toString(),
              'Content-Type': 'application/json'
            }
          });
          
          if (cvResponse.ok) {
            const cvData = await cvResponse.json();
            if (cvData.success && cvData.results) {
              setCvInfo({
                fileName: cvData.results.fileName,
                score: cvData.results.score
              });
            }
          }
        }
        
      } catch (error) {
        console.error('Error loading compatible jobs:', error);
      } finally {
        setLoading(false);
      }
    };

    loadCompatibleJobs();

    // Refresh on window focus
    const handleFocus = () => loadCompatibleJobs();
    window.addEventListener('focus', handleFocus);

    // Listen for updates
    const handleUpdate = () => loadCompatibleJobs();
    window.addEventListener('compatibility-updated', handleUpdate);
    window.addEventListener('saved-listings-updated', handleUpdate);
    window.addEventListener('cvFeedbackUpdated', handleUpdate);

    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('compatibility-updated', handleUpdate);
      window.removeEventListener('saved-listings-updated', handleUpdate);
      window.removeEventListener('cvFeedbackUpdated', handleUpdate);
    };
  }, [currentUserId, variant, maxItems]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewAll = () => {
    navigate('/Listings');
  };

  // COMPACT VARIANT - Homepage display
  if (variant === 'compact') {
    return (
      <Card 
        borderRadius="12px" 
        padding="2rem"
        style={{ 
          background: 'rgba(30, 35, 45, 0.85)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.1)',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
          height: '100%'
        }}
      >
        <Flex direction="column" gap="1.5rem" height="100%">
          <Flex justifyContent="space-between" alignItems="center">
            <Heading level={3} style={{ color: 'white', fontSize: '1.3rem' }}>
              Most Compatible Jobs
            </Heading>
            <Button
              variation="link"
              onClick={handleViewAll}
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
          
          <Flex direction="column" gap="1rem" flex="1">
            {loading ? (
              <View style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Loader size="large" />
              </View>
            ) : compatibleJobs.length > 0 ? (
              <>
                {cvInfo && (
                  <Card
                    padding="0.75rem 1rem"
                    style={{
                      backgroundColor: 'rgba(102, 126, 234, 0.15)',
                      borderRadius: '8px',
                      border: '1px solid rgba(102, 126, 234, 0.3)',
                      marginBottom: '0.5rem'
                    }}
                  >
                    <Flex alignItems="center" justifyContent="center" gap="0.5rem">
                      <Text color="rgba(255,255,255,0.6)" fontSize="0.85rem">
                        Based on:
                      </Text>
                      <Text color="white" fontSize="0.85rem" fontWeight="600">
                        {cvInfo.fileName}
                      </Text>
                      <View 
                        style={{
                          backgroundColor: 'rgba(102, 126, 234, 0.3)',
                          padding: '0.2rem 0.5rem',
                          borderRadius: '12px'
                        }}
                      >
                        <Text color="white" fontSize="0.75rem" fontWeight="bold">
                          ATS {cvInfo.score}
                        </Text>
                      </View>
                    </Flex>
                  </Card>
                )}

                {compatibleJobs.map((job, index) => (
                  <Card
                    key={job.id}
                    padding="1rem"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.05)',
                      borderRadius: '10px',
                      border: '1px solid rgba(255,255,255,0.15)',
                      transition: 'all 0.3s',
                      cursor: 'pointer'
                    }}
                    onClick={handleViewAll}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.08)';
                      e.currentTarget.style.transform = 'translateX(4px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.05)';
                      e.currentTarget.style.transform = 'translateX(0)';
                    }}
                  >
                    <Flex alignItems="center" gap="1rem">
                      <View
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          background: index === 0 
                            ? 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)' 
                            : index === 1 
                            ? 'linear-gradient(135deg, #C0C0C0 0%, #B8B8B8 100%)'
                            : 'linear-gradient(135deg, #CD7F32 0%, #B87333 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          fontWeight: 'bold',
                          fontSize: '0.9rem',
                          color: 'white',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                        }}
                      >
                        {index + 1}
                      </View>

                      <Flex direction="column" gap="0.25rem" flex="1">
                        <Text color="white" fontWeight="600" fontSize="0.95rem">
                          {job.title}
                        </Text>
                        <Flex gap="0.5rem" alignItems="center">
                          <Text color="rgba(255,255,255,0.7)" fontSize="0.85rem">
                            {job.company}
                          </Text>
                          <Text color="rgba(255,255,255,0.5)" fontSize="0.75rem">•</Text>
                          <Text color="rgba(255,255,255,0.7)" fontSize="0.85rem">
                            {job.location}
                          </Text>
                        </Flex>
                      </Flex>

                      <View style={{ width: '56px', height: '56px', position: 'relative' }}>
                        <View
                          style={{
                            width: '56px',
                            height: '56px',
                            borderRadius: '50%',
                            background: `conic-gradient(${getScoreColor(job.score)} ${job.score * 3.6}deg, rgba(255,255,255,0.1) 0deg)`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <View
                            style={{
                              width: '48px',
                              height: '48px',
                              borderRadius: '50%',
                              background: 'rgba(20, 22, 28, 0.9)',
                              border: '1px solid rgba(255,255,255,0.15)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexDirection: 'column'
                            }}
                          >
                            <Text color="white" fontWeight="bold" fontSize="1rem" style={{ lineHeight: '1' }}>
                              {job.score}
                            </Text>
                            <Text color="rgba(255,255,255,0.5)" fontSize="0.6rem" style={{ marginTop: '2px' }}>
                              match
                            </Text>
                          </View>
                        </View>
                      </View>

                      {job.isSaved && (
                        <View style={{ width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <svg width="16" height="20" viewBox="0 0 18 22" fill="#2ECC71" stroke="#2ECC71" strokeWidth="2">
                            <path d="M1 3v18l8-5 8 5V3c0-1.1-.9-2-2-2H3c-1.1 0-2 .9-2 2z"/>
                          </svg>
                        </View>
                      )}
                    </Flex>
                  </Card>
                ))}
              </>
            ) : (
              <View style={{ 
                flex: 1, 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                padding: '3rem 2rem',
                backgroundColor: 'rgba(255,255,255,0.03)',
                borderRadius: '10px',
                border: '1px dashed rgba(255,255,255,0.15)'
              }}>
                <Flex direction="column" gap="1rem" alignItems="center">
                  <Text fontSize="2rem" style={{ opacity: 0.3 }}>🎯</Text>
                  <Text color="rgba(255,255,255,0.6)" fontSize="1rem" fontWeight="500" textAlign="center">
                    No Compatible Listings Yet
                  </Text>
                  <Text color="rgba(255,255,255,0.4)" fontSize="0.9rem" textAlign="center" lineHeight="1.6">
                    Visit the Listings page and use the CV compatibility checker to compare your CV against internship descriptions.
                  </Text>
                </Flex>
              </View>
            )}
          </Flex>
        </Flex>
      </Card>
    );
  }

  // FULL VARIANT - Listings page display (unchanged)
  const totalPages = Math.ceil(sortedInternships.length / itemsPerPage);
  const paginatedInternships = sortedInternships.slice(startIndex, endIndex);

  return (
    <>
      {/* Rest of the full variant code remains the same */}
      {/* Header with sort controls */}
      {showFilters && (
        <Flex justifyContent="space-between" alignItems="center" marginBottom="1.5rem">
          <Heading level={3} style={{ color: 'white' }}>
            {sortedInternships.length} {sortedInternships.length === 1 ? 'Result' : 'Results'} Found 
            {sortedInternships.length > itemsPerPage && ` (Showing ${startIndex + 1}-${Math.min(endIndex, sortedInternships.length)})`}
          </Heading>
          
          {showSorting && (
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
                {['relevance', 'recent', 'salary'].map((option, index) => (
                  <React.Fragment key={option}>
                    {index > 0 && <Text color="rgba(255,255,255,0.3)">|</Text>}
                    <Button
                      variation={sortBy === option ? 'primary' : 'link'}
                      onClick={() => setSortBy(option)}
                      size="small"
                      style={{ 
                        color: sortBy === option ? 'white' : 'rgba(255,255,255,0.6)',
                        backgroundColor: sortBy === option ? 'rgba(102, 126, 234, 0.3)' : 'transparent',
                        border: sortBy === option ? '1px solid rgba(102, 126, 234, 0.5)' : 'none',
                        textDecoration: 'none',
                        fontWeight: sortBy === option ? 'bold' : 'normal',
                        borderRadius: '6px',
                        padding: '0.25rem 0.75rem',
                        transition: 'all 0.2s',
                        textTransform: 'capitalize'
                      }}
                    >
                      {option}
                    </Button>
                  </React.Fragment>
                ))}
              </Flex>
            </Card>
          )}
        </Flex>
      )}

      {/* Listings */}
      <Flex direction="column" gap="1rem">
        {paginatedInternships.map((internship) => {
          const isListingSaved = isSaved(internship.id);
          const compatScore = compatMap[internship.id]?.score;
          const ringColor = typeof compatScore === 'number'
            ? getScoreColor(compatScore)
            : null;

          return (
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
              {/* Save button */}
              <button
                onClick={(e) => { e.stopPropagation(); toggleSaveListing(internship); }}
                title={isListingSaved ? 'Unsave' : 'Save'}
                aria-label={isListingSaved ? 'Unsave listing' : 'Save listing'}
                style={{
                  position:'absolute',
                  left:12,
                  top:12,
                  width:36,
                  height:36,
                  borderRadius:8,
                  border:`2px solid ${isListingSaved ? '#2ECC71' : 'rgba(255,255,255,0.25)'}`,
                  background: isListingSaved ? 'rgba(46,204,113,0.15)' : 'transparent',
                  display:'flex',
                  alignItems:'center',
                  justifyContent:'center',
                  cursor:'pointer',
                  zIndex:2
                }}
              >
                <svg 
                  width="18" 
                  height="22" 
                  viewBox="0 0 18 22" 
                  fill={isListingSaved ? '#2ECC71' : 'none'}
                  stroke={isListingSaved ? '#2ECC71' : 'rgba(255,255,255,0.85)'}
                  strokeWidth="2"
                >
                  <path d="M1 3v18l8-5 8 5V3c0-1.1-.9-2-2-2H3c-1.1 0-2 .9-2 2z"/>
                </svg>
              </button>

              <Flex alignItems="center" gap="1.5rem">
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

                <Flex direction="column" gap="0.5rem" flex="1">
                  <Heading level={4} fontSize="1.25rem" style={{ color: 'white', paddingLeft: '2.75rem' }}>
                    {internship.title}
                  </Heading>
                  <Text fontSize="1rem" color="rgba(255,255,255,0.9)" style={{ paddingLeft: '2.75rem' }}>
                    {internship.company}
                  </Text>
                  <Flex gap="0.5rem" alignItems="center" flexWrap="wrap" style={{ paddingLeft: '2.75rem' }}>
                    <Text color="rgba(255,255,255,0.7)" fontSize="0.9rem">
                      {internship.location} ({internship.locationType})
                    </Text>
                    <Text color="rgba(255,255,255,0.5)">•</Text>
                    <Text color="rgba(255,255,255,0.7)" fontSize="0.9rem">
                      {internship.salary}
                    </Text>
                    <Text color="rgba(255,255,255,0.5)">•</Text>
                    <Text color="rgba(255,255,255,0.7)" fontSize="0.9rem">
                      {/* {getPostedText(internship.postedDays)} */}
                    </Text>
                  </Flex>
                  <Flex gap="0.5rem" style={{ paddingLeft: '2.75rem' }}>
                    <Badge 
                      size="small"
                      style={{
                        backgroundColor: 'rgba(102, 126, 234, 0.2)',
                        color: 'rgba(255,255,255,0.8)',
                        border: '1px solid rgba(102, 126, 234, 0.3)',
                        fontSize: '0.75rem'
                      }}
                    >
                      {internship.industry}
                    </Badge>
                    <Badge 
                      size="small"
                      style={{
                        backgroundColor: 'rgba(102, 126, 234, 0.2)',
                        color: 'rgba(255,255,255,0.8)',
                        border: '1px solid rgba(102, 126, 234, 0.3)',
                        fontSize: '0.75rem'
                      }}
                    >
                      {internship.jobType}
                    </Badge>
                    <Badge 
                      size="small"
                      style={{
                        backgroundColor: 'rgba(118, 75, 162, 0.2)',
                        color: 'rgba(255,255,255,0.8)',
                        border: '1px solid rgba(118, 75, 162, 0.3)',
                        fontSize: '0.75rem'
                      }}
                    >
                      via {internship.source}
                    </Badge>
                  </Flex>
                </Flex>

                {/* Compatibility score circle */}
                {typeof compatScore === 'number' && (
                  <div className="compat-chip" style={{ width:'64px', height:'64px', pointerEvents:'none', marginRight: '0.75rem' }}>
                    <div className="compat-ring" style={{ 
                      width:'64px', 
                      height:'64px', 
                      borderRadius:'50%', 
                      display:'flex', 
                      alignItems:'center', 
                      justifyContent:'center',
                      background: `conic-gradient(${ringColor} ${compatScore * 3.6}deg, rgba(255,255,255,0.12) 0deg)` 
                    }}>
                      <div className="compat-inner" style={{
                        width:'52px', 
                        height:'52px', 
                        borderRadius:'50%',
                        background:'rgba(20,22,28,0.9)', 
                        border:'1px solid rgba(255,255,255,.15)',
                        display:'flex', 
                        alignItems:'center', 
                        justifyContent:'center', 
                        color:'#fff', 
                        fontWeight:'800', 
                        fontSize:'1.1rem'
                      }}>
                        <span>{compatScore}</span>
                      </div>
                    </div>
                  </div>
                )}

                <Button
                  variation="primary"
                  size="large"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleInternshipClick(internship);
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
                  See Details
                </Button>
              </Flex>
            </Card>
          );
        })}
      </Flex>

      {/* Pagination */}
      {showPagination && totalPages > 1 && (
        <Card 
          borderRadius="12px" 
          padding="1rem" 
          marginTop="2rem"
          style={{
            background: 'rgba(30, 35, 45, 0.85)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.1)',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
          }}
        >
          <Flex justifyContent="center" alignItems="center" gap="0.5rem">
            <Button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              size="small"
              style={{
                background: currentPage === 1 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: currentPage === 1 ? 'rgba(255,255,255,0.3)' : 'white',
                borderRadius: '6px',
                padding: '0.5rem 1rem',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer'
              }}
            >
              Previous
            </Button>
            
            <Flex gap="0.25rem">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <Button
                  key={page}
                  onClick={() => handlePageChange(page)}
                  size="small"
                  style={{
                    background: currentPage === page ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'rgba(255,255,255,0.1)',
                    border: 'none',
                    color: 'white',
                    borderRadius: '6px',
                    minWidth: '40px',
                    padding: '0.5rem',
                    fontWeight: currentPage === page ? 'bold' : 'normal'
                  }}
                >
                  {page}
                </Button>
              ))}
            </Flex>
            
            <Button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              size="small"
              style={{
                background: currentPage === totalPages ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: currentPage === totalPages ? 'rgba(255,255,255,0.3)' : 'white',
                borderRadius: '6px',
                padding: '0.5rem 1rem',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer'
              }}
            >
              Next
            </Button>
          </Flex>
        </Card>
      )}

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
          <Heading level={4} marginBottom="1rem" style={{ color: 'white' }}>
            No internships found
          </Heading>
          <Text color="rgba(255,255,255,0.7)">
            Try adjusting your search criteria
          </Text>
        </Card>
      )}
    </>
  );
};

export default ListingsDisplay;