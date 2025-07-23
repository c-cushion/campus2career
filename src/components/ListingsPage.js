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
  CheckboxField,
  Divider
} from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import { fetchAuthSession } from 'aws-amplify/auth';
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
  const [minSalary, setMinSalary] = useState('');
  const [maxSalary, setMaxSalary] = useState('');
  const [salaryPeriod, setSalaryPeriod] = useState('annum');
  const [sortBy, setSortBy] = useState('relevance');
  
  // UI states
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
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

  // Fetch internships from API
  useEffect(() => {
    fetchInternships();
  }, []);

  const fetchInternships = async () => {
    try {
      setLoading(true);
      setError(null);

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
      
      const response = await fetch(apiEndpoint, {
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

  // Enhanced filter function
  const filteredInternships = internships.filter(internship => {
    // Keywords search (in title, company, or description)
    const keywordMatch = !keywords || 
      internship.title.toLowerCase().includes(keywords.toLowerCase()) ||
      internship.company.toLowerCase().includes(keywords.toLowerCase()) ||
      (internship.description && internship.description.toLowerCase().includes(keywords.toLowerCase()));
    
    // Location search
    const locationMatch = !location || 
      internship.location.toLowerCase().includes(location.toLowerCase());
    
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
    
    // Salary filter
    let salaryMatch = true;
    if (minSalary || maxSalary) {
      const minSalaryNum = parseFloat(minSalary) || 0;
      const maxSalaryNum = parseFloat(maxSalary) || Infinity;
      
      // Convert salary to annual for comparison
      let annualSalary = internship.salaryMin;
      if (internship.salaryPeriod === 'hour') {
        annualSalary = internship.salaryMin * 40 * 52; // 40 hours/week, 52 weeks/year
      } else if (internship.salaryPeriod === 'day') {
        annualSalary = internship.salaryMin * 5 * 52; // 5 days/week, 52 weeks/year
      }
      
      salaryMatch = annualSalary >= minSalaryNum && annualSalary <= maxSalaryNum;
    }
    
    return keywordMatch && locationMatch && remoteMatch && industryMatch && 
           jobTypeMatch && postedMatch && salaryMatch;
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
    // Search is automatic with filters, but this could trigger API call with params
    console.log('Searching with filters:', {
      keywords, location, distance, remoteOnly, 
      selectedIndustries, selectedJobTypes, postedWithin,
      minSalary, maxSalary, salaryPeriod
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

  const handleRetry = () => {
    fetchInternships();
  };

  return (
    <View style={{ position: 'relative', overflow: 'hidden', minHeight: '100vh' }}>
      {/* Global style overrides */}
      <style>{`
        /* Force purple checkboxes using filter */
        input[type="checkbox"] {
          filter: hue-rotate(240deg) saturate(3) brightness(1.2) !important;
          -webkit-filter: hue-rotate(240deg) saturate(3) brightness(1.2) !important;
          cursor: pointer !important;
          transform: scale(1.2) !important;
          margin-right: 0.75rem !important;
        }
        
        /* Alternative approach - custom checkbox */
        input[type="checkbox"] {
          -webkit-appearance: none !important;
          -moz-appearance: none !important;
          appearance: none !important;
          width: 18px !important;
          height: 18px !important;
          border: 2px solid #667eea !important;
          border-radius: 3px !important;
          background-color: rgba(255,255,255,0.1) !important;
          cursor: pointer !important;
          position: relative !important;
          margin-right: 0.75rem !important;
          transition: all 0.2s ease !important;
          vertical-align: middle !important;
          outline: none !important;
        }
        
        input[type="checkbox"]:checked {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
          border-color: #764ba2 !important;
        }
        
        input[type="checkbox"]:checked::before {
          content: '✓' !important;
          position: absolute !important;
          top: 0px !important;
          left: 3px !important;
          color: white !important;
          font-size: 14px !important;
          font-weight: bold !important;
          line-height: 16px !important;
        }
        
        input[type="checkbox"]:hover {
          border-color: #764ba2 !important;
          background-color: rgba(102, 126, 234, 0.1) !important;
        }
        
        /* Override Amplify checkbox styles */
        .amplify-checkboxfield input[type="checkbox"] {
          -webkit-appearance: none !important;
          -moz-appearance: none !important;
          appearance: none !important;
        }
        
        /* Force all text in checkboxes to be white */
        .amplify-checkboxfield,
        .amplify-checkboxfield__label,
        .amplify-checkboxfield label,
        .amplify-checkboxfield span,
        .amplify-card .amplify-checkboxfield,
        .amplify-card .amplify-checkboxfield__label,
        .amplify-card label,
        .amplify-card span {
          color: white !important;
        }
        
        /* Target any text inside the card components */
        [class*="amplify-card"] [class*="amplify-checkboxfield"],
        [class*="amplify-card"] label,
        [class*="amplify-card"] span {
          color: white !important;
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
        {!loading && !error && (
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
                Search {internships.length.toLocaleString()} Internships & Junior Roles
              </Heading>
              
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
                    <option value="0">Exact location only</option>
                    <option value="5">Within 5 miles</option>
                    <option value="10">Within 10 miles</option>
                    <option value="25">Within 25 miles</option>
                    <option value="50">Within 50 miles</option>
                    <option value="100">Within 100 miles</option>
                  </SelectField>
                </Flex>

                {/* Remote Work Option - Centered */}
                <Flex justifyContent="center" marginTop="0.5rem" marginBottom="0.5rem">
                  <CheckboxField
                    label={<span style={{ color: 'white' }}>Only show jobs with remote working</span>}
                    checked={remoteOnly}
                    onChange={(e) => setRemoteOnly(e.target.checked)}
                    style={{ color: 'white !important' }}
                    labelStyle={{ color: 'white !important' }}
                  />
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
                      <CheckboxField
                        label={<span style={{ color: 'white' }}>Select All</span>}
                        checked={selectedIndustries.length === industryOptions.length}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedIndustries([...industryOptions]);
                          } else {
                            setSelectedIndustries([]);
                          }
                        }}
                        style={{ 
                          color: 'white',
                          marginBottom: '0.5rem',
                          paddingBottom: '0.5rem',
                          borderBottom: '1px solid rgba(255,255,255,0.1)'
                        }}
                      />
                      <Flex direction="column" gap="0.5rem" style={{ paddingLeft: '1rem' }}>
                        {industryOptions.map(industry => (
                          <CheckboxField
                            key={industry}
                            label={<span style={{ color: 'white' }}>{industry}</span>}
                            checked={selectedIndustries.includes(industry)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedIndustries([...selectedIndustries, industry]);
                              } else {
                                setSelectedIndustries(selectedIndustries.filter(i => i !== industry));
                              }
                            }}
                            style={{ color: 'white' }}
                          />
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
                      <CheckboxField
                        label={<span style={{ color: 'white' }}>Select All</span>}
                        checked={selectedJobTypes.length === jobTypeOptions.length}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedJobTypes([...jobTypeOptions]);
                          } else {
                            setSelectedJobTypes([]);
                          }
                        }}
                        style={{ 
                          color: 'white',
                          marginBottom: '0.5rem',
                          paddingBottom: '0.5rem',
                          borderBottom: '1px solid rgba(255,255,255,0.1)'
                        }}
                      />
                      <Flex direction="column" gap="0.5rem" style={{ paddingLeft: '1rem' }}>
                        {jobTypeOptions.map(type => (
                          <CheckboxField
                            key={type}
                            label={<span style={{ color: 'white' }}>{type}</span>}
                            checked={selectedJobTypes.includes(type)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedJobTypes([...selectedJobTypes, type]);
                              } else {
                                setSelectedJobTypes(selectedJobTypes.filter(t => t !== type));
                              }
                            }}
                            style={{ color: 'white' }}
                          />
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
                      <option value="older">Older</option>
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
                        onChange={(e) => setMinSalary(e.target.value)}
                        type="number"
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
                        onChange={(e) => setMaxSalary(e.target.value)}
                        type="number"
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

            {/* Results Count and Sort */}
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
          accent-color: #667eea;
          background-color: #667eea;
        }
        
        /* Custom checkbox styling for better color control */
        input[type="checkbox"]:checked {
          accent-color: #764ba2;
          background-color: #764ba2;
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