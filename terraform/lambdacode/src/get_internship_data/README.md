# CV Analysis Results API

This document provides the API functions and data structures for retrieving CV analysis results from DynamoDB.

## API Functions

### 1. Get Latest CV Result

```javascript
import { fetchAuthSession } from 'aws-amplify/auth';
import awsConfig from '../aws-exports';

const API_NAME = 'cv_analysis_results';

// Function to get the latest result for a specific file
export const getLatestCVResult = async (fileName) => {
  try {
    // Get auth session and token
    const session = await fetchAuthSession();
    const idToken = session.tokens?.idToken;
    
    if (!idToken) {
      throw new Error('No authentication token available');
    }
    
    // Find API config
    const apiConfig = awsConfig.aws_cloud_logic_custom.find(
      api => api.name === API_NAME
    );
    
    if (!apiConfig) {
      throw new Error(`API '${API_NAME}' not found`);
    }
    
    // Build URL with query parameters
    const apiEndpoint = `${apiConfig.endpoint}/results?fileName=${encodeURIComponent(fileName)}&latest=true`;
    
    // Make the request
    const response = await fetch(apiEndpoint, {
      method: 'GET',
      headers: {
        'Authorization': idToken.toString(),
        'Content-Type': 'application/json',
      }
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `HTTP error! Status: ${response.status}`);
    }
    
    const data = await response.json();
    
    // Return the latest result
    return data.results; // Will be a single object when latest=true
    
  } catch (error) {
    console.error('Error fetching latest CV result:', error);
    throw error;
  }
};
```

### 2. Get All Results for a File

```javascript
// Function to get all results for a specific file
export const getAllCVResultsForFile = async (fileName, limit = 20) => {
  try {
    // Get auth session and token
    const session = await fetchAuthSession();
    const idToken = session.tokens?.idToken;
    
    if (!idToken) {
      throw new Error('No authentication token available');
    }
    
    // Find API config
    const apiConfig = awsConfig.aws_cloud_logic_custom.find(
      api => api.name === API_NAME
    );
    
    if (!apiConfig) {
      throw new Error(`API '${API_NAME}' not found`);
    }
    
    // Build URL with query parameters
    const apiEndpoint = `${apiConfig.endpoint}/results?fileName=${encodeURIComponent(fileName)}&limit=${limit}`;
    
    // Make the request
    const response = await fetch(apiEndpoint, {
      method: 'GET',
      headers: {
        'Authorization': idToken.toString(),
        'Content-Type': 'application/json',
      }
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `HTTP error! Status: ${response.status}`);
    }
    
    const data = await response.json();
    
    // Return array of results
    return data.results; // Will be an array of results
    
  } catch (error) {
    console.error('Error fetching all CV results:', error);
    throw error;
  }
};
```

## Usage Examples

```javascript
// Get latest result for a file
const latestResult = await getLatestCVResult('CV.docx');
console.log('Latest score:', latestResult.score);
console.log('Latest feedback:', latestResult.feedback);

// Get all results for a file
const allResults = await getAllCVResultsForFile('CV.docx', 10);
console.log('Total results:', allResults.length);
allResults.forEach(result => {
  console.log(`Date: ${result.createdAt}, Score: ${result.score}`);
});
```

## Data Structure

### Single Result Object (from getLatestCVResult)

```javascript
{
  analysisId: "uuid-string",
  fileName: "CV.docx",
  score: 75,                    // Score from 0-100
  timestamp: 1234567890000,     // Unix timestamp
  createdAt: "2024-06-29T15:30:00Z",
  feedback: {
    structure: "The CV has a clear structure with distinct sections...",
    content: "The work experience section effectively demonstrates...",
    keywords: "Good use of industry-relevant keywords including..."
  }
}
```

### Multiple Results Array (from getAllCVResultsForFile)

```javascript
[
  {
    analysisId: "uuid-string-1",
    fileName: "CV.docx",
    score: 75,
    timestamp: 1234567890000,
    createdAt: "2024-06-29T15:30:00Z",
    feedback: {
      structure: "...",
      content: "...",
      keywords: "..."
    }
  },
  {
    analysisId: "uuid-string-2",
    fileName: "CV.docx",
    score: 82,
    timestamp: 1234567880000,
    createdAt: "2024-06-28T14:20:00Z",
    feedback: {
      structure: "...",
      content: "...",
      keywords: "..."
    }
  }
]
```

## Key Fields for UI Display

### Score Display
- **Field**: `score`
- **Type**: Number (0-100)
- **Usage**: Display as progress bar, circular chart, or numeric value
- **Color coding**: 
  - 0-40: Red (Poor)
  - 41-60: Orange (Fair)
  - 61-80: Yellow (Good)
  - 81-100: Green (Excellent)

### Feedback Sections
- **structure**: Feedback about CV organization and layout
- **content**: Feedback about work experience and achievements
- **keywords**: Feedback about ATS optimization and industry keywords

### Timestamps
- **createdAt**: ISO string format, use for display
- **timestamp**: Unix timestamp, use for sorting

## Environment Configuration

Add to your `.env` file:
```
REACT_APP_API_ENDPOINT_CV_ANALYSIS_RESULTS=https://your-api-gateway-url.amazonaws.com/prod
```

Add to your `aws-exports.js`:
```javascript
{
  "name": "cv_analysis_results",
  "endpoint": getEnvVar('REACT_APP_API_ENDPOINT_CV_ANALYSIS_RESULTS'),
  "region": getEnvVar('REACT_APP_AWS_REGION'),
  "authorizationType": "AMAZON_COGNITO_USER_POOLS"
}
```

## Notes for Future Page Development

When building a results display page, you'll need:

1. **Score Visualization Component**
   - Display the numeric score prominently
   - Use color coding based on score ranges
   - Consider progress bar or circular gauge

2. **Feedback Display Cards**
   - Three separate cards for structure, content, and keywords
   - Use the same styling as the CV Analysis page for consistency

3. **History View**
   - Table or list showing multiple analyses
   - Sort by date (newest first)
   - Show score trend over time

4. **File Selection**
   - Dropdown or list to select which file to view results for
   - Remember selected file in component state

5. **Loading States**
   - Show skeleton loaders while fetching data
   - Handle errors gracefully with user-friendly messages

6. **Refresh Capability**
   - Button to re-fetch latest results
   - Auto-refresh after new analysis completes