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
  
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [showFilterWarning, setShowFilterWarning] = useState(false);
  
  const [selectedInternship, setSelectedInternship] = useState(null);
  const [showModal, setShowModal] = useState(false);
  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // New states for full description
  const [loadingFullDescription, setLoadingFullDescription] = useState(false);
  const [fullDescriptionError, setFullDescriptionError] = useState(null);

  const API_NAME = 'chatgpt_analysis';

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
      
      const queryParams = new URLSearchParams();
      
      if (searchParams.keywords) {
        queryParams.append('q', searchParams.keywords);
      }
      
      if (searchParams.location) {
        queryParams.append('location', searchParams.location);
      }
      
      if (searchParams.minSalary) {
        let annualMin = parseFloat(searchParams.minSalary);
        if (searchParams.salaryPeriod === 'hour') {
          annualMin = annualMin * 40 * 52;
        } else if (searchParams.salaryPeriod === 'day') {
          annualMin = annualMin * 5 * 52;
        }
        queryParams.append('salary_min', Math.round(annualMin));
      }
      
      if (searchParams.maxSalary) {
        let annualMax = parseFloat(searchParams.maxSalary);
        if (searchParams.salaryPeriod === 'hour') {
          annualMax = annualMax * 40 * 52;
        } else if (searchParams.salaryPeriod === 'day') {
          annualMax = annualMax * 5 * 52;
        }
        queryParams.append('salary_max', Math.round(annualMax));
      }
      
      queryParams.append('employment_type', 'internship');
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

  const fetchFullJobDescription = async (internship) => {
  try {
    setLoadingFullDescription(true);
    setFullDescriptionError(null);

    console.log('=== DEBUG: Full internship object ===');
    console.log(JSON.stringify(internship, null, 2));
    console.log('=== DEBUG: Internship source:', internship.source);
    console.log('=== DEBUG: Internship ID:', internship.id);
    console.log('=== DEBUG: Apply URL:', internship.apply_url);
    
    const session = await fetchAuthSession();
    const idToken = session.tokens?.idToken;
    
    if (!idToken) {
      throw new Error('No authentication token available');
    }

    const apiConfig = awsConfig.aws_cloud_logic_custom.find(
      api => api.name === 'job_details'
    );
    
    if (!apiConfig) {
      throw new Error('Job details API not configured');
    }

    const apiEndpoint = `${apiConfig.endpoint}/job-details`;
    
    // Prepare the request body based on source
    const requestBody = {
      source: internship.source,
      jobId: internship.id
    };
    
    // Add additional fields for Adzuna
    if (internship.source === 'adzuna-api') {
      const adzunaJobId = internship.id.replace('adzuna_', '');
  
      // Construct the proper Adzuna job details URL
      const properAdzunaUrl = `https://www.adzuna.co.uk/jobs/details/${adzunaJobId}`;
      
      requestBody.redirectUrl = properAdzunaUrl;  // Use the proper URL, not the tracking URL
      requestBody.job = internship.raw;
    }
    
    console.log('Fetching full description for:', internship.title);
    console.log('Source:', internship.source);
    console.log('Request body:', requestBody);
    
    const response = await fetch(apiEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': idToken.toString(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(errorData.error || 'Failed to fetch full job description');
    }

    const result = await response.json();
    
    if (result.success && result.job) {
      // Update the internship with the full description
      const updatedInternship = {
        ...internship,
        description: result.job.fullDescription || result.job.description,
        fullDescription: result.job.fullDescription || result.job.description,
        descriptionEnhanced: true
      };
      
      setSelectedInternship(updatedInternship);
    }
    
  } catch (error) {
    console.error('Error fetching full job description:', error);
    setFullDescriptionError(error.message || 'Failed to load full job description');
  } finally {
    setLoadingFullDescription(false);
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

  const filteredInternships = internships.filter(internship => {
    const remoteMatch = !remoteOnly || internship.locationType === 'Remote';
    
    const industryMatch = selectedIndustries.length === 0 || 
      selectedIndustries.includes(internship.industry);
    
    const jobTypeMatch = selectedJobTypes.length === 0 || 
      selectedJobTypes.includes(internship.jobType);
    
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

  const totalPages = Math.ceil(sortedInternships.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedInternships = sortedInternships.slice(startIndex, endIndex);

  useEffect(() => {
    setCurrentPage(1);
  }, [keywords, location, distance, remoteOnly, selectedIndustries, selectedJobTypes, postedWithin, minSalary, maxSalary, salaryPeriod]);

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearch = () => {
    const hasFilters = keywords || location || minSalary || maxSalary;
    
    if (!hasFilters) {
      setShowFilterWarning(true);
      return;
    }
    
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
      
      const currentUserId = await getCurrentUser().then(user => user.userId);
      const savedFeedback = localStorage.getItem(`cv_latest_feedback_${currentUserId}`);
      
      if (!savedFeedback) {
        setCompatibilityError('No CV uploaded. Please upload your CV in the CV Analysis section first.');
        setIsCheckingCompatibility(false);
        return;
      }
      
      const cvData = JSON.parse(savedFeedback);
      
      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken;
      const identityId = session.identityId;
      
      if (!idToken || !identityId) {
        throw new Error('No authentication token or identity available');
      }
      
      const apiConfig = awsConfig.aws_cloud_logic_custom.find(
        api => api.name === 'chatgpt_analysis'
      );
      
      if (!apiConfig) {
        throw new Error('ChatGPT analysis API not configured');
      }
      
      const s3Uri = localStorage.getItem(`cv_latest_s3uri_${currentUserId}`);
      if (!s3Uri) {
        throw new Error('CV file location not found');
      }
      
      const compatibilityPrompt = `You are an expert recruitment consultant and career adviser based in the UK, specialising in matching candidates with suitable positions. Analyse the provided CV content against the job listing details to determine compatibility and suitability.
      
Job Details:
- Title: {jobTitle}
- Industry: {jobIndustry}
- Description: {jobDescription}
- Requirements: {jobRequirements}

CV Information:
- Filename: {cvFileName}
- CV Score: {cvScore}

Provide a thorough compatibility analysis focusing on:

1. SKILLS ALIGNMENT: Compare the candidate's technical and soft skills against the job requirements. Identify exact matches, transferable skills, and any critical gaps.

2. EXPERIENCE RELEVANCE: Assess how the candidate's work history, achievements, and responsibilities align with what the employer is seeking.

3. QUALIFICATIONS MATCH: Evaluate educational background, certifications, and professional development against the role's requirements.

4. CULTURAL FIT INDICATORS: Based on the CV's tone, structure, and content, assess potential alignment with the company culture implied in the job listing.

IMPORTANT: Use British English spelling throughout (e.g., analyse not analyze, specialising not specializing, colour not color, centre not center, programme not program).

Provide your response in EXACTLY this JSON format:
{
  "compatibility_score": [0-100 representing overall match percentage],
  "explanation": "[2-3 sentences providing a concise overview of the candidate's suitability for this role, highlighting the most significant strengths and any major concerns]",
  "key_matches": [
    "[Specific skill, experience, or qualification from CV that directly matches job requirements]",
    "[Another strong match with specific examples]",
    "[Additional match - be specific and reference actual content]"
  ],
  "missing_skills": [
    "[Critical requirement from job listing not evident in CV]",
    "[Another gap that could impact application success]",
    "[Additional missing element if applicable]"
  ],
  "recommendations": [
    "[Specific advice on whether to apply and how to strengthen application]",
    "[Suggestion for addressing any gaps or enhancing CV for this role]",
    "[Additional recommendation for maximising success]"
  ]
}

Be specific, constructive, and honest in your assessment. Reference actual content from both the CV and job listing. Consider entry-level/internship expectations appropriately - don't penalise lack of extensive experience for junior roles. Focus on potential, transferable skills, and learning ability for such positions.`;

      const formattedPrompt = compatibilityPrompt
        .replace('{jobTitle}', internship.title)
        .replace('{jobIndustry}', internship.industry)
        .replace('{jobDescription}', internship.description)
        .replace('{jobRequirements}', internship.requirements ? internship.requirements.join(', ') : 'Not specified')
        .replace('{cvFileName}', cvData.fileName)
        .replace('{cvScore}', cvData.score);

      const apiEndpoint = `${apiConfig.endpoint}/${API_NAME}`;
      
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Authorization': idToken.toString(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          s3Uri: s3Uri,
          fileName: cvData.fileName,
          identityId: identityId,
          systemPrompt: formattedPrompt
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || 'Failed to check compatibility');
      }
      
      const result = await response.json();
      
      let compatibilityData;
      try {
        const parsedResult = JSON.parse(result.translated);
        compatibilityData = {
          score: parsedResult.compatibility_score || 0,
          explanation: parsedResult.explanation || 'Unable to determine compatibility.',
          key_matches: parsedResult.key_matches || [],
          missing_skills: parsedResult.missing_skills || [],
          recommendations: parsedResult.recommendations || []
        };
      } catch (parseError) {
        console.error('Error parsing compatibility result:', parseError);
        throw new Error('Invalid response format from compatibility analysis');
      }
      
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

  const handleInternshipClick = async (internship) => {
    console.log('See Details clicked for:', internship.title);
    setSelectedInternship(internship);
    setShowModal(true);
    
    // Fetch full description after showing modal
    await fetchFullJobDescription(internship);
  };

  const closeModal = () => {
    console.log('Closing modal');
    setShowModal(false);
    setSelectedInternship(null);
    setShowCompatibility(false);
    setCompatibilityResult(null);
    setCompatibilityError(null);
    setLoadingFullDescription(false);
    setFullDescriptionError(null);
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
          maxWidth: showCompatibility ? '1400px' : '800px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          position: 'relative',
          transition: 'max-width 0.3s ease-in-out'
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
            transition: 'all 0.2s',
            zIndex: 10,
            lineHeight: '1'
          }}
          onClick={closeModal}
        >
          <span style={{ transform: 'translateY(-2px)' }}>×</span>
        </button>
        
        <View padding="2rem">
          {/* Header Section */}
          <Flex direction="column" gap="1rem" marginBottom="2rem">
            {/* Title and Company - Centered */}
            <View textAlign="center">
              <Heading level={2} style={{ color: 'white', fontSize: '2rem', marginBottom: '0.5rem' }}>
                {selectedInternship.title}
              </Heading>
              <Text fontSize="1.2rem" color="rgba(255,255,255,0.9)" fontWeight="600">
                {selectedInternship.company}
              </Text>
            </View>

            {/* Match Score and Buttons - Centered below title */}
            <Flex justifyContent="center" alignItems="center" gap="1rem">
              {/* Match Score Badge */}
              <Badge 
                style={{
                  backgroundColor: `${getMatchScoreColor(selectedInternship.matchScore)}20`,
                  color: getMatchScoreColor(selectedInternship.matchScore),
                  border: `1px solid ${getMatchScoreColor(selectedInternship.matchScore)}`,
                  fontSize: '0.9rem',
                  padding: '0.5rem 0.75rem',
                  fontWeight: '600'
                }}
              >
                {selectedInternship.matchScore}% Match
              </Badge>

              {/* Action Buttons */}
              <Button
                size="medium"
                onClick={() => handleApply(selectedInternship)}
                style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  border: 'none',
                  color: 'white',
                  borderRadius: '8px',
                  padding: '0.5rem 1rem',
                  fontSize: '0.9rem',
                  fontWeight: '600',
                  boxShadow: '0 4px 15px rgba(102, 126, 234, 0.3)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                Apply Now
              </Button>
              {!showCompatibility && (
                <Button
                  size="medium"
                  onClick={() => handleCheckCompatibility(selectedInternship)}
                  isDisabled={isCheckingCompatibility}
                  style={{
                    background: 'linear-gradient(135deg, #2ECC71 0%, #27AE60 100%)',
                    border: 'none',
                    color: 'white',
                    borderRadius: '8px',
                    padding: '0.5rem 1rem',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                    boxShadow: '0 4px 15px rgba(46, 204, 113, 0.3)',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  Check CV Compatibility
                </Button>
              )}
            </Flex>
          </Flex>

<Flex gap="2rem" alignItems="flex-start">
            <View flex="1" style={{ minWidth: '350px' }}>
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

              <Card
                padding="1.5rem"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  borderRadius: '8px',
                  border: '1px solid rgba(102, 126, 234, 0.3)'
                }}
              >
                <Heading level={4} style={{ color: 'white', marginBottom: '1rem' }}>
                  Job Description
                </Heading>
                
                {loadingFullDescription ? (
                  <Flex direction="column" alignItems="center" gap="1rem" padding="2rem">
                    <Loader size="medium" />
                    <Text fontSize="0.9rem" color="rgba(255,255,255,0.8)">
                      Loading full job description...
                    </Text>
                  </Flex>
                ) : fullDescriptionError ? (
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
                    {fullDescriptionError}
                  </Alert>
                ) : (
                  <>
                    <Text color="rgba(255,255,255,0.8)" style={{ whiteSpace: 'pre-wrap' }}>
                      {selectedInternship.fullDescription || selectedInternship.description}
                    </Text>
                    
                    {selectedInternship.descriptionEnhanced && (
                      <Badge 
                        style={{
                          marginTop: '1rem',
                          backgroundColor: 'rgba(46, 204, 113, 0.2)',
                          color: '#2ECC71',
                          border: '1px solid rgba(46, 204, 113, 0.3)',
                          fontSize: '0.75rem'
                        }}
                      >
                        Full Description Loaded
                      </Badge>
                    )}
                  </>
                )}
                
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
            </View>

            {showCompatibility && (
              <View flex="1" style={{ minWidth: '350px' }}>
                <Card
                  padding="1.5rem"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.05)',
                    borderRadius: '8px',
                    border: '1px solid rgba(102, 126, 234, 0.3)',
                    height: '100%'
                  }}
                >
                  <Heading level={4} style={{ color: 'white', marginBottom: '1.5rem', textAlign: 'center' }}>
                    CV Compatibility Analysis
                  </Heading>
                  
                  {isCheckingCompatibility && (
                    <Flex direction="column" alignItems="center" gap="1rem" padding="2rem">
                      <Loader size="large" />
                      <Text fontSize="1rem" color="rgba(255,255,255,0.8)">
                        Analysing your CV against this position...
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
                      {/* Compatibility Score */}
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
                      
                      {/* Analysis Summary */}
                      <Card 
                        borderRadius="10px" 
                        padding="1.5rem" 
                        backgroundColor="rgba(52, 152, 219, 0.15)"
                        border="1px solid rgba(52, 152, 219, 0.3)"
                      >
                        <Flex direction="column" gap="0.5rem">
                          <Text color="#67b8ff" fontWeight="bold" textAlign="center">Analysis Summary</Text>
                          <Text 
                            color="rgba(255,255,255,0.85)" 
                            fontSize="0.95rem" 
                            style={{ 
                              whiteSpace: 'pre-line',
                              textAlign: 'center',
                              lineHeight: '1.6'
                            }}
                          >
                            {compatibilityResult.explanation}
                          </Text>
                        </Flex>
                      </Card>
                      
                      {/* Key Matches */}
                      {compatibilityResult.key_matches && compatibilityResult.key_matches.length > 0 && (
                        <Card 
                          borderRadius="10px" 
                          padding="1.5rem" 
                          backgroundColor="rgba(46, 204, 113, 0.15)"
                          border="1px solid rgba(46, 204, 113, 0.3)"
                        >
                          <Flex direction="column" gap="0.75rem">
                            <Text color="#2ECC71" fontWeight="bold" textAlign="center">Key Matches</Text>
                            <Flex direction="column" gap="0.5rem">
                              {compatibilityResult.key_matches.map((match, index) => (
                                <Flex key={index} alignItems="flex-start" gap="0.5rem">
                                  <Text color="#2ECC71" fontSize="1rem">✓</Text>
                                  <Text 
                                    color="rgba(255,255,255,0.85)" 
                                    fontSize="0.9rem" 
                                    style={{ lineHeight: '1.5' }}
                                  >
                                    {match}
                                  </Text>
                                </Flex>
                              ))}
                            </Flex>
                          </Flex>
                        </Card>
                      )}
                      
                      {/* Missing Skills */}
                      {compatibilityResult.missing_skills && compatibilityResult.missing_skills.length > 0 && (
                        <Card 
                          borderRadius="10px" 
                          padding="1.5rem" 
                          backgroundColor="rgba(231, 76, 60, 0.15)"
                          border="1px solid rgba(231, 76, 60, 0.3)"
                        >
                          <Flex direction="column" gap="0.75rem">
                            <Text color="#E74C3C" fontWeight="bold" textAlign="center">Areas for Development</Text>
                            <Flex direction="column" gap="0.5rem">
                              {compatibilityResult.missing_skills.map((skill, index) => (
                                <Flex key={index} alignItems="flex-start" gap="0.5rem">
                                  <Text color="#E74C3C" fontSize="1rem">•</Text>
                                  <Text 
                                    color="rgba(255,255,255,0.85)" 
                                    fontSize="0.9rem" 
                                    style={{ lineHeight: '1.5' }}
                                  >
                                    {skill}
                                  </Text>
                                </Flex>
                              ))}
                            </Flex>
                          </Flex>
                        </Card>
                      )}
                      
                      {/* Recommendations */}
                      {compatibilityResult.recommendations && compatibilityResult.recommendations.length > 0 && (
                        <Card 
                          borderRadius="10px" 
                          padding="1.5rem" 
                          backgroundColor="rgba(155, 89, 182, 0.15)"
                          border="1px solid rgba(155, 89, 182, 0.3)"
                        >
                          <Flex direction="column" gap="0.75rem">
                            <Text color="#9B59B6" fontWeight="bold" textAlign="center">Recommendations</Text>
                            <Flex direction="column" gap="0.5rem">
                              {compatibilityResult.recommendations.map((recommendation, index) => (
                                <Flex key={index} alignItems="flex-start" gap="0.5rem">
                                  <Text color="#9B59B6" fontSize="1rem">→</Text>
                                  <Text 
                                    color="rgba(255,255,255,0.85)" 
                                    fontSize="0.9rem" 
                                    style={{ lineHeight: '1.5' }}
                                  >
                                    {recommendation}
                                  </Text>
                                </Flex>
                              ))}
                            </Flex>
                          </Flex>
                        </Card>
                      )}
                    </Flex>
                  )}
                </Card>
              </View>
            )}
          </Flex>
        </View>
      </div>
    </div>
  );
};

  return (
    <View style={{ position: 'relative', overflow: 'hidden', minHeight: '100vh' }}>
      {showModal && selectedInternship && (
        <InternshipModal />
      )}
      
      <style>{`
        .amplify-checkboxfield,
        .amplify-checkboxfield__label,
        .amplify-checkboxfield label,
        .amplify-checkboxfield span {
          color: white !important;
        }
        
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
        
        input[type="checkbox"]:not(:checked),
        .amplify-checkboxfield__input:not(:checked) {
          border: 2px solid rgba(255, 255, 255, 0.3) !important;
          background: transparent !important;
          box-shadow: none !important;
        }
        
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
        
        @keyframes checkboxReset {
          from { opacity: 0.999; }
          to { opacity: 1; }
        }
        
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
        
        .custom-checkbox:focus {
          outline: 2px solid #764ba2 !important;
          outline-offset: 2px !important;
        }
      `}</style>
      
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

        {!loading && (
          <>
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
              
              <Flex direction="column" gap="1rem">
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
                     
                     <Flex gap="0.25rem">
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
                       
                       {currentPage > 3 && (
                         <Text color="rgba(255,255,255,0.5)" style={{ padding: '0.5rem' }}>...</Text>
                       )}
                       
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
                       
                       {currentPage < totalPages - 2 && (
                         <Text color="rgba(255,255,255,0.5)" style={{ padding: '0.5rem' }}>...</Text>
                       )}
                       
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
       
       input[type="text"], 
       input[type="number"], 
       input[type="search"] {
         color: white !important;
         background-color: rgba(255,255,255,0.1) !important;
       }
       
       input::placeholder {
         color: rgba(255, 255, 255, 0.5) !important;
       }
       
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
       
       input[type="checkbox"] {
         margin-right: 0.5rem;
       }
       
       .amplify-checkboxfield__label {
         color: white !important;
       }
       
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
       
       .amplify-textfield__input,
       .amplify-selectfield__select {
         background-color: transparent !important;
         border: none !important;
       }
       
       .amplify-textfield,
       .amplify-selectfield {
         background-color: transparent !important;
       }
       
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