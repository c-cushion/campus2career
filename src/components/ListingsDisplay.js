import React, { useState, useEffect } from 'react';
import {
  Flex,
  View,
  Text,
  Heading,
  Button,
  Card,
  Badge,
  Loader,
  SelectField
} from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import { fetchAuthSession } from 'aws-amplify/auth';
import awsConfig from '../aws-exports';
import JobDetailsModal from './JobDetailsModal';

const ListingsDisplay = ({ 
  variant = 'full',
  sortedInternships = [],
  startIndex = 0,
  endIndex = 10,
  sortBy = 'relevance',
  setSortBy,
  itemsPerPage = 10,
  currentPage = 1,
  setCurrentPage,
  handleInternshipClick,
  toggleSaveListing,
  isSaved,
  compatMap = {},
  maxItems,
  showPagination = true,
  showSorting = true,
  showFilters = true
}) => {
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Modal state for compact variant
  const [showModal, setShowModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);

  // Handler functions for modal
  const handleJobClick = (job) => {
    // Prepare the job data with compatibility info if it exists
    const jobWithCompatibility = {
      ...job,
      score: job.score || job.matchScore || 0,
      scoreDetails: job.scoreDetails || {
        explanation: job.scoreHighlights?.recommendation || '',
        keyMatches: job.scoreDetails?.keyMatches || [],
        missingSkills: job.scoreDetails?.missingSkills || [],
        recommendations: job.scoreDetails?.recommendations || []
      }
    };
    setSelectedJob(jobWithCompatibility);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedJob(null);
  };

  const handleApply = (job) => {
    const applyUrl = job.apply_url || job.url || job.applyUrl;
    if (applyUrl) {
      window.open(applyUrl, '_blank', 'noopener,noreferrer');
    }
  };

  // Fetch saved jobs with scores for compact variant
  const fetchSavedJobsWithScores = async () => {
    try {
      setLoading(true);
      setError(null);

      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken;
      
      if (!idToken) {
        throw new Error('No authentication token available');
      }

      const getSavedJobsApi = awsConfig.aws_cloud_logic_custom.find(
        api => api.name === 'get_saved_job'
      );
      
      if (!getSavedJobsApi) {
        throw new Error('Saved jobs API not configured');
      }
      
      const url = `${getSavedJobsApi.endpoint}/saved-job?limit=10&includeScore=true`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': idToken.toString(),
          'Content-Type': 'application/json',
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch saved jobs');
      }
      
      const data = await response.json();
      
      if (data.jobs && Array.isArray(data.jobs)) {
        // Filter jobs with scores and sort by score
        const jobsWithScores = data.jobs
          .filter(job => job.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, maxItems || 5)
          .map(job => {
            const details = job.jobDetails || {};
            return {
              id: job.jobId,
              title: details.title || job.title || 'Untitled',
              company: details.company || job.company || '',
              location: details.location || job.location || '',
              locationType: details.locationType || 'On-site',
              salary: details.salary || job.salary || 'Not specified',
              description: details.description || 'No description available',
              requirements: details.requirements || [],
              apply_url: details.url || job.url || '',
              source: details.source || job.source || 'Saved',
              industry: details.industry || details.category || 'General',
              jobType: details.jobType || job.jobType || 'Full-time',
              postedDays: 0,
              score: job.score || 0,
              matchScore: job.score || 0,
              savedAt: job.savedAt,
              scoreDetails: job.scoreDetails || null,
              scoreHighlights: job.scoreHighlights || null
            };
          });
        
        setInternships(jobsWithScores);
      }
    } catch (err) {
      console.error('Error fetching saved jobs:', err);
      setError('Failed to load recommended jobs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (variant === 'compact') {
      fetchSavedJobsWithScores();
    }
  }, [variant, maxItems]);

  const getCompatibilityColor = (score) => {
    if (score >= 80) return '#2ECC71';
    if (score >= 60) return '#F39C12';
    if (score >= 40) return '#E67E22';
    return '#E74C3C';
  };

  // Compact variant for HomePage
  if (variant === 'compact') {
    return (
      <>
        <Card 
          borderRadius="12px" 
          padding="1.5rem"
          style={{ 
            background: 'rgba(30, 35, 45, 0.85)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.1)',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
            height: '100%'
          }}
        >
          <Flex direction="column" gap="1rem" height="100%">
            <Heading level={3} style={{ color: 'white', fontSize: '1.3rem' }}>
              Most Compatible Jobs
            </Heading>
            
            {loading ? (
              <Flex justifyContent="center" alignItems="center" flex="1">
                <Loader size="large" />
              </Flex>
            ) : error ? (
              <Text color="rgba(255,255,255,0.7)" textAlign="center">{error}</Text>
            ) : internships.length === 0 ? (
              <Flex direction="column" gap="1rem" justifyContent="center" alignItems="center" flex="1">
                <Text fontSize="2rem">🎯</Text>
                <Text color="rgba(255,255,255,0.7)" textAlign="center">
                  Upload your CV to see job recommendations based on compatibility
                </Text>
              </Flex>
            ) : (
              <Flex direction="column" gap="0.75rem">
                {internships.map((job, index) => (
                  <Card
                    key={job.id}
                    padding="1rem"
                    borderRadius="8px"
                    backgroundColor="rgba(255,255,255,0.05)"
                    border="1px solid rgba(102, 126, 234, 0.2)"
                    style={{ 
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                    onClick={() => handleJobClick(job)}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.08)';
                      e.currentTarget.style.transform = 'translateX(4px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.05)';
                      e.currentTarget.style.transform = 'translateX(0)';
                    }}
                  >
                    <Flex justifyContent="space-between" alignItems="center">
                      <Flex direction="column" gap="0.25rem" flex="1">
                        <Text 
                          fontWeight="600" 
                          color="white" 
                          fontSize="0.95rem"
                          style={{ 
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {job.title}
                        </Text>
                        <Text color="rgba(255,255,255,0.7)" fontSize="0.85rem">
                          {job.company} • {job.location}
                        </Text>
                      </Flex>
                      
                      <View
                        style={{
                          width: '50px',
                          height: '50px',
                          borderRadius: '50%',
                          background: `conic-gradient(${getCompatibilityColor(job.score)} ${job.score * 3.6}deg, rgba(255,255,255,0.1) 0deg)`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          marginLeft: '1rem'
                        }}
                      >
                        <View
                          style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '50%',
                            background: 'rgba(30, 35, 45, 0.9)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: '1px solid rgba(255,255,255,0.1)'
                          }}
                        >
                          <Text 
                            color="white" 
                            fontWeight="bold" 
                            fontSize="0.9rem"
                          >
                            {job.score}
                          </Text>
                        </View>
                      </View>
                    </Flex>
                  </Card>
                ))}
              </Flex>
            )}
          </Flex>
        </Card>

        {/* Modal for compact variant */}
        {showModal && selectedJob && (
          <JobDetailsModal
            showModal={showModal}
            job={selectedJob}
            onClose={handleCloseModal}
            onApply={handleApply}
            readOnly={true}
            compatibilityResult={
              selectedJob.score > 0 ? {
                score: selectedJob.score,
                explanation: selectedJob.scoreDetails?.explanation || '',
                key_matches: selectedJob.scoreDetails?.keyMatches || [],
                missing_skills: selectedJob.scoreDetails?.missingSkills || [],
                recommendations: selectedJob.scoreDetails?.recommendations || []
              } : null
            }
          />
        )}
      </>
    );
  }

  // Full variant for Listings page
  return (
    <View>
      {showSorting && (
        <Card 
          borderRadius="12px" 
          padding="1.5rem" 
          marginBottom="2rem"
          style={{
            background: 'rgba(30, 35, 45, 0.85)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.1)',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
          }}
        >
          <Flex justifyContent="space-between" alignItems="center">
            <Heading level={3} style={{ color: 'white' }}>
              {sortedInternships.length} Internships Found
            </Heading>
            
            <SelectField
              label="Sort by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{ 
                minWidth: '200px',
                backgroundColor: 'rgba(255,255,255,0.1)',
                color: 'white',
                borderRadius: '8px'
              }}
            >
              <option value="relevance">Relevance</option>
              <option value="recent">Most Recent</option>
              <option value="salary">Highest Salary</option>
            </SelectField>
          </Flex>
        </Card>
      )}

      <Flex direction="column" gap="1rem">
        {sortedInternships.slice(startIndex, endIndex).map((internship) => {
          const compatScore = compatMap[internship.id]?.score;
          const saved = isSaved && isSaved(internship.id);
          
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
                cursor: 'pointer',
                transition: 'all 0.3s'
              }}
              onClick={() => handleInternshipClick(internship)}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 15px 40px rgba(0,0,0,0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 10px 30px rgba(0,0,0,0.3)';
              }}
            >
              <Flex alignItems="center" gap="1.5rem">
                <View
                  backgroundColor="rgba(102, 126, 234, 0.1)"
                  width="80px"
                  height="80px"
                  borderRadius="8px"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  flexShrink="0"
                >
                  <Text color="rgba(102, 126, 234, 0.8)" fontSize="0.875rem" fontWeight="bold">
                    {internship.company.substring(0, 3).toUpperCase()}
                  </Text>
                </View>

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
                    {saved && (
                      <>
                        <Text color="rgba(255,255,255,0.5)">•</Text>
                        <Badge 
                          style={{
                            backgroundColor: 'rgba(46, 204, 113, 0.2)',
                            color: '#2ECC71',
                            border: '1px solid rgba(46, 204, 113, 0.3)',
                            fontSize: '0.7rem'
                          }}
                        >
                          SAVED
                        </Badge>
                      </>
                    )}
                  </Flex>
                </Flex>

                {typeof compatScore === 'number' && (
                  <View
                    style={{
                      width: '64px',
                      height: '64px',
                      borderRadius: '50%',
                      background: `conic-gradient(${getCompatibilityColor(compatScore)} ${compatScore * 3.6}deg, rgba(255,255,255,0.12) 0deg)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <View
                      style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '50%',
                        background: 'rgba(20,22,28,0.9)',
                        border: '1px solid rgba(255,255,255,0.15)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontWeight: '800',
                        fontSize: '1.1rem'
                      }}
                    >
                      {compatScore}
                    </View>
                  </View>
                )}

                <Button
                  variation="primary"
                  size="large"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSaveListing(internship);
                  }}
                  style={{
                    background: saved
                      ? 'rgba(46, 204, 113, 0.2)'
                      : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    border: saved ? '2px solid #2ECC71' : 'none',
                    minWidth: '120px',
                    fontSize: '1rem',
                    fontWeight: '600',
                    color: saved ? '#2ECC71' : 'white',
                    borderRadius: '8px'
                  }}
                >
                  {saved ? 'Saved' : 'Save'}
                </Button>
              </Flex>
            </Card>
          );
        })}
      </Flex>

      {showPagination && sortedInternships.length > itemsPerPage && (
        <Flex justifyContent="center" gap="0.5rem" marginTop="2rem">
          {Array.from({ length: Math.ceil(sortedInternships.length / itemsPerPage) }, (_, i) => (
            <Button
              key={i + 1}
              size="small"
              variation={currentPage === i + 1 ? 'primary' : 'link'}
              onClick={() => setCurrentPage(i + 1)}
              style={{
                minWidth: '40px',
                background: currentPage === i + 1
                  ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                  : 'transparent',
                color: 'white',
                border: currentPage === i + 1 ? 'none' : '1px solid rgba(255,255,255,0.3)'
              }}
            >
              {i + 1}
            </Button>
          ))}
        </Flex>
      )}
    </View>
  );
};

export default ListingsDisplay;