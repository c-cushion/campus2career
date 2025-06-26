import React, { useState } from 'react';
import { 
  Flex,
  View,
  Text,
  Heading,
  Button,
  Card,
  SelectField,
  SearchField,
  Badge
} from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';

const InternshipListings = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIndustry, setSelectedIndustry] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [sortBy, setSortBy] = useState('relevance');

  // Sample internship data - replace with your actual data
  const internships = [
    {
      id: 1,
      title: 'Data Science Intern',
      company: 'TechCorp UK',
      location: 'London',
      locationType: 'Hybrid',
      salary: '£25,000/year',
      matchScore: 92,
      postedDays: 2,
      industry: 'Technology'
    },
    {
      id: 2,
      title: 'Software Engineering Intern',
      company: 'FinTech Solutions',
      location: 'Manchester',
      locationType: 'Remote',
      salary: '£28,500/year',
      matchScore: 78,
      postedDays: 1,
      industry: 'Technology'
    },
    {
      id: 3,
      title: 'Marketing Analytics Intern',
      company: 'Global Media Group',
      location: 'Birmingham',
      locationType: 'On-site',
      salary: '£22,000/year',
      matchScore: 65,
      postedDays: 3,
      industry: 'Marketing'
    },
    // Add more internships as needed
  ];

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

  return (
    <View padding="2rem">
      {/* Search and Filter Section */}
      <Card borderRadius="8px" padding="2rem" marginBottom="2rem">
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
                backgroundColor: 'white',
                borderRadius: '8px',
                border: '2px solid #E0E0E0'
              }}
            />
          </View>
          
          <SelectField
            label=""
            placeholder="Industry"
            value={selectedIndustry}
            onChange={(e) => setSelectedIndustry(e.target.value)}
            size="large"
            style={{ 
              minWidth: '150px',
              backgroundColor: 'white',
              borderRadius: '8px',
              border: '2px solid #E0E0E0'
            }}
          >
            <option value="all">All Industries</option>
            <option value="Technology">Technology</option>
            <option value="Finance">Finance</option>
            <option value="Marketing">Marketing</option>
            <option value="Healthcare">Healthcare</option>
            <option value="Education">Education</option>
          </SelectField>
          
          <SelectField
            label=""
            placeholder="Location"
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
            size="large"
            style={{ 
              minWidth: '150px',
              backgroundColor: 'white',
              borderRadius: '8px',
              border: '2px solid #E0E0E0'
            }}
          >
            <option value="all">All Locations</option>
            <option value="London">London</option>
            <option value="Manchester">Manchester</option>
            <option value="Birmingham">Birmingham</option>
            <option value="Leeds">Leeds</option>
            <option value="Edinburgh">Edinburgh</option>
          </SelectField>
        </Flex>
      </Card>

      {/* Results Count and Sort */}
      <Flex justifyContent="space-between" alignItems="center" marginBottom="1.5rem">
        <Heading level={3}>{sortedInternships.length} Internships Found</Heading>
        
        <Flex alignItems="center" gap="0.5rem">
          <Text color="#647686">Sort by:</Text>
          <Button
            variation={sortBy === 'relevance' ? 'primary' : 'link'}
            onClick={() => setSortBy('relevance')}
            size="small"
            style={{ 
              color: sortBy === 'relevance' ? '#3498DB' : '#647686',
              backgroundColor: 'transparent',
              textDecoration: 'none',
              fontWeight: sortBy === 'relevance' ? 'bold' : 'normal'
            }}
          >
            Relevance
          </Button>
          <Text color="#E0E0E0">|</Text>
          <Button
            variation={sortBy === 'recent' ? 'primary' : 'link'}
            onClick={() => setSortBy('recent')}
            size="small"
            style={{ 
              color: sortBy === 'recent' ? '#3498DB' : '#647686',
              backgroundColor: 'transparent',
              textDecoration: 'none',
              fontWeight: sortBy === 'recent' ? 'bold' : 'normal'
            }}
          >
            Most Recent
          </Button>
        </Flex>
      </Flex>

      {/* Internship Listings */}
      <Flex direction="column" gap="1rem">
        {sortedInternships.map((internship) => (
          <Card 
            key={internship.id} 
            borderRadius="8px" 
            padding="1.5rem"
            style={{
              border: '1px solid #E0E0E0',
              transition: 'box-shadow 0.2s',
              cursor: 'pointer'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <Flex alignItems="center" gap="1.5rem">
              {/* Company Logo Placeholder */}
              <View
                backgroundColor="#F0F0F0"
                width="80px"
                height="80px"
                borderRadius="8px"
                display="flex"
                alignItems="center"
                justifyContent="center"
                flexShrink="0"
              >
                <Text color="#A0A0A0" fontSize="0.875rem" fontWeight="bold">
                  LOGO
                </Text>
              </View>

              {/* Job Details */}
              <Flex direction="column" gap="0.5rem" flex="1">
                <Heading level={4} fontSize="1.25rem">
                  {internship.title}
                </Heading>
                <Text fontSize="1rem" color="#333">
                  {internship.company}
                </Text>
                <Flex gap="0.5rem" alignItems="center" flexWrap="wrap">
                  <Text color="#647686" fontSize="0.9rem">
                    {internship.location} ({internship.locationType})
                  </Text>
                  <Text color="#647686">•</Text>
                  <Text color="#647686" fontSize="0.9rem">
                    {internship.salary}
                  </Text>
                  <Text color="#647686">•</Text>
                  <Text color="#647686" fontSize="0.9rem">
                    {getPostedText(internship.postedDays)}
                  </Text>
                </Flex>
              </Flex>

              {/* Match Score */}
              <View
                width="80px"
                height="80px"
                borderRadius="50%"
                border={`3px solid ${getMatchScoreColor(internship.matchScore)}`}
                display="flex"
                alignItems="center"
                justifyContent="center"
                flexDirection="column"
                backgroundColor="white"
                flexShrink="0"
              >
                <Text 
                  fontSize="1.5rem" 
                  fontWeight="bold" 
                  color={getMatchScoreColor(internship.matchScore)}
                >
                  {internship.matchScore}%
                </Text>
                <Text 
                  fontSize="0.75rem" 
                  color="#647686"
                >
                  Match
                </Text>
              </View>

              {/* Apply Button */}
              <Button
                variation="primary"
                backgroundColor="#3498DB"
                size="large"
                onClick={(e) => {
                  e.stopPropagation();
                  // Handle apply action
                  console.log(`Applying to ${internship.title} at ${internship.company}`);
                }}
                style={{
                  minWidth: '120px',
                  fontSize: '1rem',
                  fontWeight: '500'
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
          borderRadius="8px" 
          padding="3rem"
          textAlign="center"
          backgroundColor="#F8F9FA"
        >
          <Heading level={4} marginBottom="1rem">No internships found</Heading>
          <Text color="#647686">
            Try adjusting your search filters or browse all available internships
          </Text>
        </Card>
      )}
    </View>
  );
};

export default InternshipListings;