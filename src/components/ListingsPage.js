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
  Alert,
  TextField,
  Divider
} from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import { fetchAuthSession, getCurrentUser} from 'aws-amplify/auth';
import awsConfig from '../aws-exports';

const InternshipListings = () => {
  // Search and filter states
  const [keywords, setKeywords] = useState('');
  const [location, setLocation] = useState('');
  const [distance, setDistance] = useState('50');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [selectedIndustries, setSelectedIndustries] = useState([]);
  const [selectedJobTypes, setSelectedJobTypes] = useState([]);
  const [postedWithin, setPostedWithin] = useState('any');
  const [showCompatibility, setShowCompatibility] = useState(false);
  const [compatibilityResult, setCompatibilityResult] = useState(null);
  const [isCheckingCompatibility, setIsCheckingCompatibility] = useState(false);
  const [compatibilityError, setCompatibilityError] = useState(null);
  const [minSalary, setMinSalary] = useState('');
  const [maxSalary, setMaxSalary] = useState('');
  const [salaryPeriod, setSalaryPeriod] = useState('annum');
  const [sortBy, setSortBy] = useState('relevance');
  
  // UI states
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(false); // Changed to false initially
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false); // Track if user has searched
  const [showFilterWarning, setShowFilterWarning] = useState(false); // Show warning for no filters
  
  // Modal states
  const [selectedInternship, setSelectedInternship] = useState(null);
  const [showModal, setShowModal] = useState(false);
  
  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Industry options based on common categories
  const industryOptions = [
    'Advertising, Media & Entertainment',
    'Agriculture, Forestry & Fishing',
    'Call Centre & Customer Services',
    'Community & Sport',
    'Construction & Civil Engineering',
    'Consulting & Corporate Strategy',
    'Defence, Military & Armed Forces',
    'Education',
    'Engineering',
    'Finance, Accounting & Banking',
    'Food & Hospitality',
    'Healthcare & Medical',
    'HR & Recruitment',
    'IT & Telecommunications',
    'Legal',
    'Manufacturing',
    'Mining, Energy, Oil & Gas',
    'Office & Administration',
    'Other',
    'Real Estate & Property',
    'Retail & Consumer Products',
    'Sales & Marketing',
    'Science, Biotech & Pharmaceuticals',
    'Self Employment',
    'Trades & Services',
    'Transport & Logistics',
    'Travel & Tourism'
  ];

  // Job type options - focused on internships and junior roles
  const jobTypeOptions = [
    'Internship',
    'Graduate Internship',
    'Summer Internship',
    'Placement Year',
    'Industrial Placement',
    'Junior Developer',
    'Junior Analyst',
    'Graduate Programme',
    'Entry Level',
    'Apprenticeship',
    'Trainee Position',
    'Work Experience'
  ];

  // Don't fetch on initial load - removed useEffect that calls fetchInternships

  const fetchInternships = async (searchParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      setShowFilterWarning(false);

      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken;
      
      if (!idToken) {
        throw new Error('No authentication token available');
      }

      const apiConfig = awsConfig.aws_cloud_logic_custom.find(
        api => api.name === 'get_intership_data'
      );
      
      if (!apiConfig) {
        throw new Error('API get_intership_data not found in aws-exports configuration');
      }

      const apiEndpoint = `${apiConfig.endpoint}/get_internship_data`;
      
      // Build query parameters based on filters
      const queryParams = new URLSearchParams();
      
      if (searchParams.keywords) {
        queryParams.append('q', searchParams.keywords);
      }
      
      if (searchParams.location) {
        queryParams.append('location', searchParams.location);
      }
      
      // Convert salary to annual if needed
      if (searchParams.minSalary) {
        let annualMin = parseFloat(searchParams.minSalary);
        if (searchParams.salaryPeriod === 'hour') {
          annualMin = annualMin * 40 * 52; // Convert hourly to annual
        } else if (searchParams.salaryPeriod === 'day') {
          annualMin = annualMin * 5 * 52; // Convert daily to annual
        }
        queryParams.append('salary_min', Math.round(annualMin));
      }
      
      if (searchParams.maxSalary) {
        let annualMax = parseFloat(searchParams.maxSalary);
        if (searchParams.salaryPeriod === 'hour') {
          annualMax = annualMax * 40 * 52; // Convert hourly to annual
        } else if (searchParams.salaryPeriod === 'day') {
          annualMax = annualMax * 5 * 52; // Convert daily to annual
        }
        queryParams.append('salary_max', Math.round(annualMax));
      }
      
      // Set employment type to internship by default
      queryParams.append('employment_type', 'internship');
      
      // Set limit
      queryParams.append('limit', '100');
      
      const url = `${apiEndpoint}?${queryParams.toString()}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': idToken.toString(),
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || `Request failed with status: ${response.status}`);
      }

      const responseData = await response.json();
      
      if (responseData.success && responseData.results && responseData.results.jobs) {
        const transformedInternships = responseData.results.jobs.map((job, index) => ({
          id: job.jobId,
          title: job.title,
          company: job.company,
          location: job.location.city || job.location.display,
          locationType: job.is_remote ? 'Remote' : 'On-site',
          salary: job.salary.display || `£${job.salary.min || 'N/A'}-${job.salary.max || 'N/A'}/${job.salary.period || 'hour'}`,
          salaryMin: job.salary.min || 0,
          salaryMax: job.salary.max || 0,
          salaryPeriod: job.salary.period || 'annum',
          matchScore: Math.floor(Math.random() * 40) + 60,
          postedDate: job.posted_date,
          postedDays: calculateDaysAgo(job.posted_date),
          industry: job.category || 'General',
          jobType: job.job_type || 'Full-time',
          description: job.description,
          requirements: job.requirements,
          apply_url: job.apply_url,
          source: job.source,
          raw: job
        }));

        setInternships(transformedInternships);
        setHasSearched(true);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      console.error('Error fetching internships:', err);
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

  const calculateDaysAgo = (dateString) => {
    if (!dateString) return 0;
    const postedDate = new Date(dateString);
    const today = new Date();
    const diffTime = Math.abs(today - postedDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  // Filter internships locally after they've been fetched
  const filteredInternships = internships.filter(internship => {
    // Remote filter
    const remoteMatch = !remoteOnly || internship.locationType === 'Remote';
    
    // Industry filter
    const industryMatch = selectedIndustries.length === 0 || 
      selectedIndustries.includes(internship.industry);
    
    // Job type filter
    const jobTypeMatch = selectedJobTypes.length === 0 || 
      selectedJobTypes.includes(internship.jobType);
    
    // Posted within filter
    let postedMatch = true;
    if (postedWithin !== 'any') {
      if (postedWithin === 'older') {
        postedMatch = internship.postedDays > 30;
      } else {
        const days = parseInt(postedWithin);
        postedMatch = internship.postedDays <= days;
      }
    }
    
    return remoteMatch && industryMatch && jobTypeMatch && postedMatch;
  });

  // Sort internships
  const sortedInternships = [...filteredInternships].sort((a, b) => {
    if (sortBy === 'relevance') {
      return b.matchScore - a.matchScore;
    } else if (sortBy === 'recent') {
      return a.postedDays - b.postedDays;
    } else if (sortBy === 'salary') {
      return b.salaryMin - a.salaryMin;
    }
    return 0;
  });

  // Pagination logic
  const totalPages = Math.ceil(sortedInternships.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedInternships = sortedInternships.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [keywords, location, distance, remoteOnly, selectedIndustries, selectedJobTypes, postedWithin, minSalary, maxSalary, salaryPeriod]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
    // Scroll to top of results
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearch = () => {
    // Check if any filters are applied
    const hasFilters = keywords || location || minSalary || maxSalary;
    
    if (!hasFilters) {
      setShowFilterWarning(true);
      return;
    }
    
    // Call API with search parameters
    fetchInternships({
      keywords,
      location,
      minSalary,
      maxSalary,
      salaryPeriod
    });
  };

  const clearFilters = () => {
    setKeywords('');
    setLocation('');
    setDistance('50');
    setRemoteOnly(false);
    setSelectedIndustries([]);
    setSelectedJobTypes([]);
    setPostedWithin('any');
    setMinSalary('');
    setMaxSalary('');
    setSalaryPeriod('annum');
    setShowFilterWarning(false);
  };

  const getMatchScoreColor = (score) => {
    if (score >= 80) return '#2ECC71';
    if (score >= 60) return '#F39C12';
    return '#E74C3C';
  };

  const getPostedText = (days) => {
    if (days === 0) return 'Posted today';
    if (days === 1) return 'Posted yesterday';
    return `Posted ${days} days ago`;
  };

  const handleApply = (internship) => {
    if (internship.apply_url) {
      window.open(internship.apply_url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleCheckCompatibility = async (internship) => {
  try {
    setIsCheckingCompatibility(true);
    setCompatibilityError(null);
    setShowCompatibility(true);
    
    // Get the latest CV feedback from localStorage
    const currentUserId = await getCurrentUser().then(user => user.userId);
    const savedFeedback = localStorage.getItem(`cv_latest_feedback_${currentUserId}`);
    
    if (!savedFeedback) {
      setCompatibilityError('No CV uploaded. Please upload your CV in the CV Analysis section first.');
      setIsCheckingCompatibility(false);
      return;
    }
    
    const cvData = JSON.parse(savedFeedback);
    
    // Call the API to check compatibility
    const session = await fetchAuthSession();
    const idToken = session.tokens?.idToken;
    
    if (!idToken) {
      throw new Error('No authentication token available');
    }
    
    // Find the API endpoint (you'll need to create this endpoint)
    const apiConfig = awsConfig.aws_cloud_logic_custom.find(
      api => api.name === 'cv_job_compatibility'
    );
    
    if (!apiConfig) {
      throw new Error('Compatibility API not configured');
    }
    
    const apiEndpoint = `${apiConfig.endpoint}/check_compatibility`;
    
    const response = await fetch(apiEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': idToken.toString(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jobTitle: internship.title,
        jobDescription: internship.description,
        jobRequirements: internship.requirements,
        jobIndustry: internship.industry,
        cvFileName: cvData.fileName,
        cvScore: cvData.score
      })
    });
    
    if (!response.ok) {
      throw new Error('Failed to check compatibility');
    }
    
    const result = await response.json();
    
    // Parse the compatibility result
    const compatibilityData = {
      score: result.compatibility_score || 0,
      explanation: result.explanation || 'Unable to determine compatibility.',
      keyMatches: result.key_matches || [],
      missingSkills: result.missing_skills || [],
      recommendations: result.recommendations || []
    };
    
    setCompatibilityResult(compatibilityData);
    
  } catch (error) {
    console.error('Error checking compatibility:', error);
    setCompatibilityError(error.message || 'Failed to check compatibility. Please try again.');
  } finally {
    setIsCheckingCompatibility(false);
  }
};

const getCompatibilityColor = (score) => {
  if (score >= 80) return '#2ECC71';
  if (score >= 60) return '#F39C12';
  if (score >= 40) return '#E67E22';
  return '#E74C3C';
};

const getCompatibilityLabel = (score) => {
  if (score >= 80) return 'Excellent Match';
  if (score >= 60) return 'Good Match';
  if (score >= 40) return 'Fair Match';
  return 'Poor Match';
};

  const handleInternshipClick = (internship) => {
    console.log('See Details clicked for:', internship.title);
    console.log('Setting showModal to true');
    setSelectedInternship(internship);
    setShowModal(true);
  };

  const closeModal = () => {
    console.log('Closing modal');
    setShowModal(false);
    setSelectedInternship(null);
    setShowCompatibility(false);
    setCompatibilityResult(null);
    setCompatibilityError(null);
  };

  const handleRetry = () => {
    if (keywords || location || minSalary || maxSalary) {
      fetchInternships({
        keywords,
        location,
        minSalary,
        maxSalary,
        salaryPeriod
      });
    } else {
      setShowFilterWarning(true);
    }
  };

  // Handle salary input validation
  const handleMinSalaryChange = (e) => {
    const value = e.target.value;
    if (value === '' || parseFloat(value) >= 0) {
      setMinSalary(value);
    }
  };

  const handleMaxSalaryChange = (e) => {
    const value = e.target.value;
    if (value === '' || parseFloat(value) >= 0) {
      setMaxSalary(value);
    }
  };

// Modal Component
const InternshipModal = () => {
  console.log('Modal render check - showModal:', showModal, 'selectedInternship:', selectedInternship);
  
  if (!showModal || !selectedInternship) return null;

  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '2rem',
        overflowY: 'auto',
        backdropFilter: 'blur(5px)'
      }}
      onClick={closeModal}
    >
      <div 
        style={{
          background: 'rgba(30, 35, 45, 0.95)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '12px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
          maxWidth: '800px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          position: 'relative'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button 
          style={{
            position: 'absolute',
            top: '1rem',
            right: '1rem',
            background: 'rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.2)',
            color: 'white',
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: '1.5rem',
            transition: 'all 0.2s'
          }}
          onClick={closeModal}
        >
          ×
        </button>
        
        <View padding="2rem">
          {/* Header Section */}
          <Flex direction="column" gap="1rem" marginBottom="2rem">
            <Heading level={2} style={{ color: 'white', fontSize: '2rem' }}>
              {selectedInternship.title}
            </Heading>
            
            <Text fontSize="1.2rem" color="rgba(255,255,255,0.9)" fontWeight="600">
              {selectedInternship.company}
            </Text>

            {/* Match Score */}
            <Flex gap="1rem" alignItems="center">
              <Badge 
                style={{
                  backgroundColor: `${getMatchScoreColor(selectedInternship.matchScore)}20`,
                  color: getMatchScoreColor(selectedInternship.matchScore),
                  border: `1px solid ${getMatchScoreColor(selectedInternship.matchScore)}`,
                  fontSize: '0.9rem',
                  padding: '0.25rem 0.75rem'
                }}
              >
                {selectedInternship.matchScore}% Match
              </Badge>
            </Flex>
          </Flex>

          {/* Key Details Card */}
          <Card
            padding="1.5rem"
            marginBottom="2rem"
            style={{
              backgroundColor: 'rgba(255,255,255,0.05)',
              borderRadius: '8px',
              border: '1px solid rgba(102, 126, 234, 0.3)'
            }}
          >
            <Flex direction="column" gap="1rem">
              <Flex gap="2rem" flexWrap="wrap">
                <View>
                  <Text color="rgba(255,255,255,0.6)" fontSize="0.85rem" marginBottom="0.25rem">Location</Text>
                  <Text color="white" fontWeight="500">{selectedInternship.location}</Text>
                  <Text color="rgba(255,255,255,0.7)" fontSize="0.9rem">({selectedInternship.locationType})</Text>
                </View>
                <View>
                  <Text color="rgba(255,255,255,0.6)" fontSize="0.85rem" marginBottom="0.25rem">Salary</Text>
                  <Text color="white" fontWeight="500">{selectedInternship.salary}</Text>
                </View>
                <View>
                  <Text color="rgba(255,255,255,0.6)" fontSize="0.85rem" marginBottom="0.25rem">Posted</Text>
                  <Text color="white" fontWeight="500">{getPostedText(selectedInternship.postedDays)}</Text>
                </View>
              </Flex>
              
              <Divider style={{ borderColor: 'rgba(255,255,255,0.1)' }} />
              
              <Flex gap="0.5rem" flexWrap="wrap">
                <Badge 
                  style={{
                    backgroundColor: 'rgba(102, 126, 234, 0.2)',
                    color: 'rgba(255,255,255,0.8)',
                    border: '1px solid rgba(102, 126, 234, 0.3)',
                    fontSize: '0.8rem'
                  }}
                >
                  {selectedInternship.industry}
                </Badge>
                <Badge 
                  style={{
                    backgroundColor: 'rgba(102, 126, 234, 0.2)',
                    color: 'rgba(255,255,255,0.8)',
                    border: '1px solid rgba(102, 126, 234, 0.3)',
                    fontSize: '0.8rem'
                  }}
                >
                  {selectedInternship.jobType}
                </Badge>
                <Badge 
                  style={{
                    backgroundColor: 'rgba(118, 75, 162, 0.2)',
                    color: 'rgba(255,255,255,0.8)',
                    border: '1px solid rgba(118, 75, 162, 0.3)',
                    fontSize: '0.8rem'
                  }}
                >
                  via {selectedInternship.source}
                </Badge>
              </Flex>
            </Flex>
          </Card>

          {/* Job Description */}
          <Card
            padding="1.5rem"
            marginBottom="2rem"
            style={{
              backgroundColor: 'rgba(255,255,255,0.05)',
              borderRadius: '8px',
              border: '1px solid rgba(102, 126, 234, 0.3)'
            }}
          >
            <Heading level={4} style={{ color: 'white', marginBottom: '1rem' }}>
              Job Description
            </Heading>
            <Text color="rgba(255,255,255,0.8)" style={{ whiteSpace: 'pre-wrap' }}>
              {selectedInternship.description}
            </Text>
            
            {selectedInternship.requirements && selectedInternship.requirements.length > 0 && (
              <>
                <Heading level={4} style={{ color: 'white', marginTop: '1.5rem', marginBottom: '1rem' }}>
                  Requirements
                </Heading>
                <ul style={{ color: 'rgba(255,255,255,0.8)', paddingLeft: '1.5rem' }}>
                  {selectedInternship.requirements.map((req, index) => (
                    <li key={index} style={{ marginBottom: '0.5rem' }}>{req}</li>
                  ))}
                </ul>
              </>
            )}
          </Card>

          {/* Action Buttons */}
          <Flex gap="1rem" justifyContent="center" flexWrap="wrap">
            <Button
              size="large"
              onClick={() => handleApply(selectedInternship)}
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                border: 'none',
                color: 'white',
                borderRadius: '8px',
                padding: '0.75rem 2rem',
                fontSize: '1rem',
                fontWeight: '600',
                boxShadow: '0 4px 15px rgba(102, 126, 234, 0.3)',
                cursor: 'pointer'
              }}
            >
              Apply Now
            </Button>
            {!showCompatibility && (
              <Button
                size="large"
                onClick={() => handleCheckCompatibility(selectedInternship)}
                isDisabled={isCheckingCompatibility}
                style={{
                  background: 'linear-gradient(135deg, #2ECC71 0%, #27AE60 100%)',
                  border: 'none',
                  color: 'white',
                  borderRadius: '8px',
                  padding: '0.75rem 2rem',
                  fontSize: '1rem',
                  fontWeight: '600',
                  boxShadow: '0 4px 15px rgba(46, 204, 113, 0.3)',
                  cursor: 'pointer'
                }}
              >
                Check CV Compatibility
              </Button>
            )}
            <Button
              size="large"
              onClick={closeModal}
              style={{
                background: 'rgba(255,255,255,0.1)',
                border: '2px solid rgba(102, 126, 234, 0.3)',
                color: 'white',
                borderRadius: '8px',
                padding: '0.75rem 1.5rem',
                fontSize: '1rem',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Close
            </Button>
          </Flex>

          {/* Compatibility Analysis Section - CV Assistance Style */}
          {showCompatibility && (
            <Card
              marginTop="2rem"
              padding="1.5rem"
              style={{
                backgroundColor: 'rgba(255,255,255,0.05)',
                borderRadius: '8px',
                border: '1px solid rgba(102, 126, 234, 0.3)'
              }}
            >
              <Heading level={4} style={{ color: 'white', marginBottom: '1.5rem', textAlign: 'center' }}>
                CV Compatibility Analysis
              </Heading>
              
              {isCheckingCompatibility && (
                <Flex direction="column" alignItems="center" gap="1rem" padding="2rem">
                  <Loader size="large" />
                  <Text fontSize="1rem" color="rgba(255,255,255,0.8)">
                    Analyzing your CV against this position...
                  </Text>
                </Flex>
              )}
              
              {compatibilityError && !isCheckingCompatibility && (
                <Alert
                  variation="error"
                  style={{
                    backgroundColor: 'rgba(231, 76, 60, 0.2)',
                    border: '2px solid rgba(231, 76, 60, 0.5)',
                    color: 'white',
                    borderRadius: '8px',
                    marginBottom: '1rem'
                  }}
                >
                  {compatibilityError}
                </Alert>
              )}
              
              {compatibilityResult && !isCheckingCompatibility && (
                <Flex direction="column" gap="1.5rem">
                  {/* Compatibility Score - Like CV Assistance Page */}
                  <Card 
                    borderRadius="12px"
                    padding="1.5rem"
                    backgroundColor="rgba(255,255,255,0.05)"
                    style={{ 
                      boxShadow: '0 5px 15px rgba(0,0,0,0.2)',
                      backdropFilter: 'blur(20px)',
                      border: '1px solid rgba(255,255,255,0.1)'
                    }}
                  >
                    <Flex direction="column" gap="1rem">
                      <Flex justifyContent="space-between" alignItems="center">
                        <Text fontWeight="bold" fontSize="1.1rem" color="white">Compatibility Score</Text>
                        <View 
                          backgroundColor={getCompatibilityColor(compatibilityResult.score)}
                          padding="0.25rem 0.75rem"
                          borderRadius="20px"
                        >
                          <Text color="white" fontSize="0.8rem" fontWeight="bold">
                            {getCompatibilityLabel(compatibilityResult.score)}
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
                            backgroundColor={getCompatibilityColor(compatibilityResult.score)}
                            height="12px" 
                            width={`${compatibilityResult.score}%`}
                            style={{
                              borderRadius: '6px',
                              transition: 'width 0.5s ease-in-out'
                            }}
                          />
                        </View>
                        <Flex justifyContent="center" alignItems="baseline" gap="0.25rem">
                          <Text fontWeight="bold" fontSize="1.5rem" color="white">{compatibilityResult.score}</Text>
                          <Text fontSize="1rem" color="rgba(255,255,255,0.7)">/100</Text>
                        </Flex>
                      </Flex>
                    </Flex>
                  </Card>
                  
                  {/* Summary - Blue Box Style */}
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
                        <Text color="#67b8ff" fontWeight="bold">Analysis Summary:</Text>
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
                        {compatibilityResult.explanation}
                      </Text>
                    </Flex>
                  </Card>
                  
                  {/* Strengths - Blue Box Style */}
                  {compatibilityResult.keyMatches && compatibilityResult.keyMatches.length > 0 && (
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
                          <Text fontSize="1.2rem">✓</Text>
                          <Text color="#67b8ff" fontWeight="bold">Matching Strengths:</Text>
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
                          {compatibilityResult.keyMatches.join('\n\n')}
                        </Text>
                      </Flex>
                    </Card>
                  )}
                  
                  {/* Areas for Improvement - Blue Box Style */}
                  {compatibilityResult.missingSkills && compatibilityResult.missingSkills.length > 0 && (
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
                          <Text fontSize="1.2rem">📈</Text>
                          <Text color="#67b8ff" fontWeight="bold">Areas for Improvement:</Text>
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
                          {compatibilityResult.missingSkills.join('\n\n')}
                        </Text>
                      </Flex>
                    </Card>
                  )}
                </Flex>
              )}
            </Card>
          )}
        </View>
      </div>
    </div>
  );
};

  return (
    <View style={{ position: 'relative', overflow: 'hidden', minHeight: '100vh' }}>
      {/* Modal - Rendered at top level */}
      {showModal && selectedInternship && (
        <InternshipModal />
      )}
      
      {/* Global style overrides */}
      <style>{`
        /* Force all text in checkboxes to be white */
        .amplify-checkboxfield,
        .amplify-checkboxfield__label,
        .amplify-checkboxfield label,
        .amplify-checkboxfield span {
          color: white !important;
        }
        
        /* Base checkbox state */
        input[type="checkbox"],
        .amplify-checkboxfield__input {
          border: 2px solid rgba(255, 255, 255, 0.3) !important;
          background: transparent !important;
          box-shadow: none !important;
          transition: all 0.1s ease !important;
          animation: checkboxReset 0.01s !important;
          transform: translateZ(0) !important;
          will-change: border-color !important;
        }
        
        /* Unchecked state - force immediate reset */
        input[type="checkbox"]:not(:checked),
        .amplify-checkboxfield__input:not(:checked) {
          border: 2px solid rgba(255, 255, 255, 0.3) !important;
          background: transparent !important;
          box-shadow: none !important;
        }
        
        /* Remove all focus states */
        input[type="checkbox"]:focus,
        input[type="checkbox"]:focus-visible,
        input[type="checkbox"]:focus-within,
        input[type="checkbox"]:active,
        .amplify-checkboxfield__input:focus,
        .amplify-checkboxfield__input:focus-visible,
        .amplify-checkboxfield__input:focus-within,
        .amplify-checkboxfield__input:active {
          outline: none !important;
          box-shadow: none !important;
          border: 2px solid rgba(255, 255, 255, 0.3) !important;
        }
        
        /* Micro animation to force repaint */
        @keyframes checkboxReset {
          from { opacity: 0.999; }
          to { opacity: 1; }
        }
        
        /* Custom checkbox styles */
        .custom-checkbox {
          -webkit-appearance: none !important;
          -moz-appearance: none !important;
          appearance: none !important;
          width: 18px !important;
          height: 18px !important;
          border: 2px solid rgba(255, 255, 255, 0.3) !important;
          border-radius: 3px !important;
          background-color: transparent !important;
          cursor: pointer !important;
          position: relative !important;
          transition: all 0.2s ease !important;
          margin-right: 0.75rem !important;
          flex-shrink: 0 !important;
        }
        
        .custom-checkbox:checked {
          background-color: #667eea !important;
          border-color: #667eea !important;
        }
        
        .custom-checkbox:checked::after {
          content: '✓' !important;
          position: absolute !important;
          top: 50% !important;
          left: 50% !important;
          transform: translate(-50%, -50%) !important;
          color: white !important;
          font-size: 14px !important;
          font-weight: bold !important;
        }
        
        .custom-checkbox:hover:not(:checked) {
          border-color: rgba(255, 255, 255, 0.5) !important;
        }
        
        .custom-checkbox:hover:checked {
          background-color: #764ba2 !important;
          border-color: #764ba2 !important;
        }
        
        /* Remove focus outline for cleaner look */
        .custom-checkbox:focus {
          outline: 2px solid #764ba2 !important;
          outline-offset: 2px !important;
        }
      `}</style>
      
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
        {/* Animated bubbles */}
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

        {/* Main Content */}
        {!loading && (
          <>
            {/* Enhanced Search Section */}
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
              <Heading level={3} marginBottom="1.5rem" style={{ color: 'white' }}>
                Search Internships & Junior Roles
              </Heading>
              
              {/* Show filter warning */}
              {showFilterWarning && (
                <Alert
                  variation="error"
                  isDismissible={true}
                  onDismiss={() => setShowFilterWarning(false)}
                  style={{ 
                    marginBottom: '1rem',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(231, 76, 60, 0.2)',
                    border: '2px solid rgba(231, 76, 60, 0.5)',
                    color: 'white'
                  }}
                >
                  Please add at least one filter (keywords, location, or salary range) for a better search experience.
                </Alert>
              )}
              
              {/* Primary Search Fields */}
              <Flex direction="column" gap="1rem">
                {/* Keywords Row */}
                <View>
                  <Text color="rgba(255,255,255,0.9)" fontSize="0.9rem" marginBottom="0.5rem" fontWeight="600">
                    Keywords
                  </Text>
                  <TextField
                    placeholder='e.g. Marketing and "Social Media"'
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    size="large"
                    style={{ 
                      backgroundColor: 'rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                      border: '2px solid rgba(102, 126, 234, 0.3)',
                      color: 'white'
                    }}
                  />
                </View>

                {/* Location Row */}
                <Flex gap="1rem" alignItems="flex-end">
                  <View flex="1">
                    <Text color="rgba(255,255,255,0.9)" fontSize="0.9rem" marginBottom="0.5rem" fontWeight="600">
                      Location(s)
                    </Text>
                    <TextField
                      placeholder="e.g. Manchester, London"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      size="large"
                      style={{ 
                        backgroundColor: 'rgba(255,255,255,0.1)',
                        borderRadius: '8px',
                        border: '2px solid rgba(102, 126, 234, 0.3)',
                        color: 'white'
                      }}
                    />
                  </View>
                  <SelectField
                    label=""
                    value={distance}
                    onChange={(e) => setDistance(e.target.value)}
                    size="large"
                    style={{ 
                      minWidth: '180px',
                      backgroundColor: 'rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                      border: '2px solid rgba(102, 126, 234, 0.3)',
                      color: 'white'
                    }}
                  >
                    <option value="5">Within 5 miles</option>
                    <option value="10">Within 10 miles</option>
                    <option value="25">Within 25 miles</option>
                    <option value="50">Within 50 miles</option>
                    <option value="100">Within 100 miles</option>
                  </SelectField>
                </Flex>

                {/* Remote Work Option - Centered */}
                <Flex justifyContent="center" marginTop="0.5rem" marginBottom="0.5rem">
                  <label 
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      cursor: 'pointer' 
                    }}
                  >
                    <input
                      type="checkbox"
                      className="custom-checkbox"
                      checked={remoteOnly}
                      onChange={(e) => setRemoteOnly(e.target.checked)}
                    />
                    <span style={{ color: 'white' }}>Only show jobs with remote working</span>
                  </label>
                </Flex>

                <Divider style={{ borderColor: 'rgba(255,255,255,0.1)', margin: '0.5rem 0' }} />

                {/* Industries and Job Types Row */}
                <Flex gap="1rem" direction={{ base: 'column', large: 'row' }}>
                  <View flex="1">
                    <Text color="rgba(255,255,255,0.9)" fontSize="0.9rem" marginBottom="0.5rem" fontWeight="600">
                      Industries
                    </Text>
                    <Card
                      padding="1rem"
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.05)',
                        borderRadius: '8px',
                        border: '2px solid rgba(102, 126, 234, 0.3)',
                        maxHeight: '300px',
                        overflowY: 'auto'
                      }}
                    >
                      {/* Select All checkbox */}
                      <label 
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          cursor: 'pointer',
                          marginBottom: '0.5rem',
                          paddingBottom: '0.5rem',
                          borderBottom: '1px solid rgba(255,255,255,0.1)'
                        }}
                      >
                        <input
                          type="checkbox"
                          className="custom-checkbox"
                          checked={selectedIndustries.length === industryOptions.length}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedIndustries([...industryOptions]);
                            } else {
                              setSelectedIndustries([]);
                            }
                          }}
                        />
                        <span style={{ color: 'white' }}>Select All</span>
                      </label>
                      <Flex direction="column" gap="0.25rem" style={{ paddingLeft: '0.5rem' }}>
                        {industryOptions.map(industry => (
                          <label 
                            key={industry}
                            style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              cursor: 'pointer',
                              marginBottom: '0.25rem'
                            }}
                          >
                            <input
                              type="checkbox"
                              className="custom-checkbox"
                              checked={selectedIndustries.includes(industry)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedIndustries([...selectedIndustries, industry]);
                                } else {
                                  setSelectedIndustries(selectedIndustries.filter(i => i !== industry));
                                }
                              }}
                            />
                            <span style={{ color: 'white', fontSize: '0.95rem' }}>{industry}</span>
                          </label>
                        ))}
                      </Flex>
                    </Card>
                  </View>

                  <View flex="1">
                    <Text color="rgba(255,255,255,0.9)" fontSize="0.9rem" marginBottom="0.5rem" fontWeight="600">
                      Job Type
                    </Text>
                    <Card
                      padding="1rem"
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.05)',
                        borderRadius: '8px',
                        border: '2px solid rgba(102, 126, 234, 0.3)',
                        maxHeight: '300px',
                        overflowY: 'auto'
                      }}
                    >
                      {/* Select All checkbox */}
                      <label 
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          cursor: 'pointer',
                          marginBottom: '0.5rem',
                          paddingBottom: '0.5rem',
                          borderBottom: '1px solid rgba(255,255,255,0.1)'
                        }}
                      >
                        <input
                          type="checkbox"
                          className="custom-checkbox"
                          checked={selectedJobTypes.length === jobTypeOptions.length}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedJobTypes([...jobTypeOptions]);
                            } else {
                              setSelectedJobTypes([]);
                            }
                          }}
                        />
                        <span style={{ color: 'white' }}>Select All</span>
                      </label>
                      <Flex direction="column" gap="0.25rem" style={{ paddingLeft: '0.5rem' }}>
                        {jobTypeOptions.map(type => (
                          <label 
                            key={type}
                            style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              cursor: 'pointer',
                              marginBottom: '0.25rem'
                            }}
                          >
                            <input
                              type="checkbox"
                              className="custom-checkbox"
                              checked={selectedJobTypes.includes(type)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedJobTypes([...selectedJobTypes, type]);
                                } else {
                                  setSelectedJobTypes(selectedJobTypes.filter(t => t !== type));
                                }
                              }}
                            />
                            <span style={{ color: 'white', fontSize: '0.95rem' }}>{type}</span>
                          </label>
                        ))}
                      </Flex>
                    </Card>
                  </View>
                </Flex>

                {/* Posted and Salary Row */}
                <Flex gap="1rem" direction={{ base: 'column', large: 'row' }}>
                  <View flex="1">
                    <Text color="rgba(255,255,255,0.9)" fontSize="0.9rem" marginBottom="0.5rem" fontWeight="600">
                      Posted
                    </Text>
                    <SelectField
                      value={postedWithin}
                      onChange={(e) => setPostedWithin(e.target.value)}
                      size="large"
                      style={{ 
                        backgroundColor: 'rgba(255,255,255,0.1)',
                        borderRadius: '8px',
                        border: '2px solid rgba(102, 126, 234, 0.3)',
                        color: 'white'
                      }}
                    >
                      <option value="any">Any time</option>
                      <option value="1">Today</option>
                      <option value="2">Within 2 days</option>
                      <option value="3">Within 3 days</option>
                      <option value="7">Within 7 days</option>
                      <option value="14">Within 14 days</option>
                      <option value="30">Within 30 days</option>
                      <option value="older">Older than 30 days</option>
                    </SelectField>
                  </View>

                  <View flex="1">
                    <Text color="rgba(255,255,255,0.9)" fontSize="0.9rem" marginBottom="0.5rem" fontWeight="600">
                      Salary Range
                    </Text>
                    <Flex gap="0.5rem" alignItems="center" justifyContent="center">
                      <Text color="rgba(255,255,255,0.7)" fontSize="1rem">£</Text>
                      <TextField
                        placeholder="Min"
                        value={minSalary}
                        onChange={handleMinSalaryChange}
                        type="number"
                        min="0"
                        size="large"
                        style={{ 
                          backgroundColor: 'rgba(255,255,255,0.1)',
                          borderRadius: '8px',
                          border: '2px solid rgba(102, 126, 234, 0.3)',
                          color: 'white',
                          width: '120px'
                        }}
                      />
                      <Text color="rgba(255,255,255,0.7)">to</Text>
                      <Text color="rgba(255,255,255,0.7)" fontSize="1rem">£</Text>
                      <TextField
                        placeholder="Max"
                        value={maxSalary}
                        onChange={handleMaxSalaryChange}
                        type="number"
                        min="0"
                        size="large"
                        style={{ 
                          backgroundColor: 'rgba(255,255,255,0.1)',
                          borderRadius: '8px',
                          border: '2px solid rgba(102, 126, 234, 0.3)',
                          color: 'white',
                          width: '120px'
                        }}
                      />
                      <SelectField
                        label=""
                        value={salaryPeriod}
                        onChange={(e) => setSalaryPeriod(e.target.value)}
                        size="large"
                        style={{ 
                          backgroundColor: 'rgba(255,255,255,0.1)',
                          borderRadius: '8px',
                          border: '2px solid rgba(102, 126, 234, 0.3)',
                          color: 'white',
                          width: '180px'
                        }}
                      >
                        <option value="annum">per annum</option>
                        <option value="hour">per hour</option>
                        <option value="day">per day</option>
                      </SelectField>
                    </Flex>
                  </View>
                </Flex>

                {/* Search Buttons */}
                <Flex gap="1rem" justifyContent="space-between" marginTop="1rem">
                  <Flex gap="1rem">
                    <Button
                      onClick={clearFilters}
                      style={{
                        background: 'rgba(255,255,255,0.1)',
                        border: '2px solid rgba(102, 126, 234, 0.3)',
                        color: 'white',
                        borderRadius: '8px',
                        padding: '0.75rem 1.5rem',
                        fontSize: '1rem',
                        fontWeight: '600'
                      }}
                    >
                      Clear Filters
                    </Button>
                  </Flex>
                  <Button
                    onClick={handleSearch}
                    size="large"
                    style={{
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      border: 'none',
                      color: 'white',
                      borderRadius: '8px',
                      padding: '0.75rem 3rem',
                      fontSize: '1.1rem',
                      fontWeight: '600',
                      boxShadow: '0 4px 15px rgba(102, 126, 234, 0.3)'
                    }}
                  >
                    Search
                  </Button>
                </Flex>
              </Flex>
            </Card>

            {/* Results Count and Sort - Only show after search */}
            {hasSearched && !error && (
              <>
                <Flex justifyContent="space-between" alignItems="center" marginBottom="1.5rem">
                  <Heading level={3} style={{ color: 'white' }}>
                    {sortedInternships.length} {sortedInternships.length === 1 ? 'Result' : 'Results'} Found 
                    {sortedInternships.length > itemsPerPage && ` (Showing ${startIndex + 1}-${Math.min(endIndex, sortedInternships.length)})`}
                  </Heading>
                  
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
                </Flex>

                {/* Internship Listings */}
                <Flex direction="column" gap="1rem">
                  {paginatedInternships.map((internship) => (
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
                          <Flex gap="0.5rem">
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

                        {/* See Details Button */}
                        <Button
                          variation="primary"
                          size="large"
                          onClick={(e) => {
                            e.stopPropagation();
                            console.log('See Details button clicked for:', internship.title);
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
                  ))}
                </Flex>

                {/* Pagination Controls */}
                {totalPages > 1 && (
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
                      
                      {/* Page numbers */}
                      <Flex gap="0.25rem">
                        {/* Always show first page */}
                        <Button
                          onClick={() => handlePageChange(1)}
                          size="small"
                          style={{
                            background: currentPage === 1 ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'rgba(255,255,255,0.1)',
                            border: 'none',
                            color: 'white',
                            borderRadius: '6px',
                            minWidth: '40px',
                            padding: '0.5rem',
                            fontWeight: currentPage === 1 ? 'bold' : 'normal'
                          }}
                        >
                          1
                        </Button>
                        
                        {/* Show dots if there's a gap */}
                        {currentPage > 3 && (
                          <Text color="rgba(255,255,255,0.5)" style={{ padding: '0.5rem' }}>...</Text>
                        )}
                        
                        {/* Show pages around current page */}
                        {Array.from({ length: totalPages }, (_, i) => i + 1)
                          .filter(page => page > 1 && page < totalPages && Math.abs(page - currentPage) <= 1)
                          .map(page => (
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
                        
                        {/* Show dots if there's a gap */}
                        {currentPage < totalPages - 2 && (
                          <Text color="rgba(255,255,255,0.5)" style={{ padding: '0.5rem' }}>...</Text>
                        )}
                        
                        {/* Always show last page if more than 1 page */}
                        {totalPages > 1 && (
                          <Button
                            onClick={() => handlePageChange(totalPages)}
                            size="small"
                            style={{
                              background: currentPage === totalPages ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'rgba(255,255,255,0.1)',
                              border: 'none',
                              color: 'white',
                              borderRadius: '6px',
                              minWidth: '40px',
                              padding: '0.5rem',
                              fontWeight: currentPage === totalPages ? 'bold' : 'normal'
                            }}
                          >
                            {totalPages}
                          </Button>
                        )}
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

            {/* Initial State - Before any search */}
            {!hasSearched && !loading && !error && (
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
                <Heading level={3} marginBottom="1rem" style={{ color: 'white' }}>
                  Welcome to the Internship Search
                </Heading>
                <Text color="rgba(255,255,255,0.7)" fontSize="1.1rem">
                  Use the search filters above to find your perfect internship or junior role.
                  Add keywords, location, or salary requirements to get started.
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
        
        /* Style text inputs */
        input[type="text"], 
        input[type="number"], 
        input[type="search"] {
          color: white !important;
          background-color: rgba(255,255,255,0.1) !important;
        }
        
        input::placeholder {
          color: rgba(255, 255, 255, 0.5) !important;
        }
        
        /* Style select dropdowns with grey background */
        select {
          color: white !important;
          background-color: rgba(255,255,255,0.1) !important;
        }
        
        select option {
          background-color: #2a2d35 !important;
          color: white !important;
          padding: 8px !important;
        }
        
        select option:hover,
        select option:focus,
        select option:checked {
          background-color: #3a3d45 !important;
          color: white !important;
        }
        
        /* Checkbox styling */
        input[type="checkbox"] {
          margin-right: 0.5rem;
        }
        
        /* Label text color in checkbox lists */
        .amplify-checkboxfield__label {
          color: white !important;
        }
        
        /* Scrollbar styling for checkbox lists */
        .amplify-card::-webkit-scrollbar {
          width: 8px;
        }
        
        .amplify-card::-webkit-scrollbar-track {
          background: rgba(255,255,255,0.05);
          border-radius: 4px;
        }
        
        .amplify-card::-webkit-scrollbar-thumb {
          background: rgba(102, 126, 234, 0.3);
          border-radius: 4px;
        }
        
        .amplify-card::-webkit-scrollbar-thumb:hover {
          background: rgba(102, 126, 234, 0.5);
        }
        
        /* Remove default Amplify UI styles that conflict */
        .amplify-textfield__input,
        .amplify-selectfield__select {
          background-color: transparent !important;
          border: none !important;
        }
        
        .amplify-textfield,
        .amplify-selectfield {
          background-color: transparent !important;
        }
        
        /* Ensure dropdown arrow is visible */
        select {
          background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.5)' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e");
          background-repeat: no-repeat;
          background-position: right 0.7rem center;
          background-size: 1.5em 1.5em;
          padding-right: 2.5rem;
        }
      `}</style>
    </View>
  );
};

export default InternshipListings;