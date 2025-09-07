# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)


LATEST UPDATES 

17/07/2025

Internship Job Search API Development
API Research & Analysis

Researched 5 job search APIs: Internships API (RapidAPI), JSearch API, Reed.co.uk API, Adzuna API, and LinkedIn Jobs API
Analysed response formats and identified structural differences between APIs
Designed unified data format to standardise all API responses

Mock Data Creation

Created 125 realistic UK-based internship job listings (25 per API)
Generated data with proper British English spelling and grammar
Used correct UK locations, GBP currency, and realistic salary ranges
Structured mock data to match each API's exact response format

Lambda Function Development

Built comprehensive Lambda function with 5 parallel API fetchers
Implemented individual API control via environment variables (enable/disable + mock/real flags)
Added data transformation functions to convert all APIs to unified format
Included advanced filtering (search query, location, remote jobs, source selection)
Added error handling and detailed logging for debugging

Infrastructure & Permissions

Created Terraform variables for flexible API configuration
Set up S3 bucket storage for WireMock data (wiremock-data/ folder)
Configured IAM policies for S3 read access from Lambda
Resolved VPC networking issues (private subnet to S3 access)
Added S3 Gateway VPC endpoint for direct, free S3 access

Configuration Management

Implemented environment-based configuration (development/production)
Designed Terraform variable structure for easy API management in environment files
Added sensitive credential handling for real API keys
Enabled granular control: each API can be independently enabled/disabled and switched between mock/real data

Testing & Debugging

Debugged Lambda timeout issues (30-second S3 access problems)
Resolved VPC networking with Gateway endpoint implementation
Tested API functionality with various query parameters
Verified mock data loading and transformation pipeline

Key Features Delivered

Parallel API calls for optimal performance
Individual API control (5 separate enable/mock flags)
Unified response format regardless of source API
Advanced filtering and search capabilities
Cost-effective S3 mock data storage
Easy transition path from mock to real APIs
Comprehensive error handling and logging
VPC-compatible architecture with proper security

API Query Capabilities

Search by keywords (?q=software)
Filter by location (?location=london)
Remote jobs only (?remote=true)
Limit results (?limit=20)
Select specific APIs (?sources=reed,adzuna)
Combine multiple filters

Result: Production-ready internship job search API with flexible mock/real data switching and unified response format.

19/07/2025
Changelog Summary
Enhanced Internship Search Functionality
Major Improvements:

Implemented comprehensive search and filtering system similar to professional job boards (Jobserve/Indeed style)

Added keyword search with support for quoted phrases
Location search with distance radius selector (exact location to 100 miles)
Remote working filter option
Industries filter with checkbox selection and "Select All" option
Job types filter focused on internships and junior roles
Posted date filter including "Older" option for listings over 30 days
Salary range filter with min/max fields and period selector (per annum/hour/day)


Updated industry categories to match UK job market standards (27 categories including "Advertising, Media & Entertainment", "Finance, Accounting & Banking", etc.)
Refined job type options to focus specifically on entry-level positions:

Internship, Graduate Internship, Summer Internship
Placement Year, Industrial Placement
Junior Developer, Junior Analyst
Graduate Programme, Entry Level
Apprenticeship, Trainee Position, Work Experience


Implemented pagination system

10 listings per page maximum
Smart page navigation with previous/next buttons
Shows current range (e.g., "Showing 1-10")
Smooth scroll to top on page change


Enhanced UI/UX styling

Changed checkbox colours from default blue to purple gradient (#667eea to #764ba2)
Ensured all text in filter sections displays in white for better visibility
Added grey background (#2a2d35) to all dropdown menus for dark theme consistency
Maintained existing purple gradient theme throughout
Added pound sterling (£) symbols to salary input fields


Fixed various technical issues

Resolved JSX syntax errors
Implemented ThemeProvider for Amplify UI customisation
Added aggressive CSS overrides to ensure styling consistency
Wrapped checkbox labels in spans with inline styles for guaranteed white text



Result: A fully functional, professional-looking internship search interface tailored specifically for UK students and graduates seeking entry-level opportunities, with comprehensive filtering options and an attractive dark theme with purple accents.

20/07/2025
Change Log - UK Internship Search API Integration
Summary
Researched and evaluated internship search APIs for the UK market. Selected Reed API for initial implementation with Adzuna as a planned future integration. Abandoned Rapids API platform due to extremely poor user reviews and untrustworthy sellers.
Research Phase
APIs Selected

Reed.co.uk API: Selected for implementation

Free access with registration
1,000 requests per day limit
Full search capabilities confirmed


Adzuna API: Planned for future integration

Free access with registration
Flexible rate limits
Full search capabilities confirmed



Platform Changes

Rapids API platform completely abandoned due to:

Extremely poor user reviews
Untrustworthy sellers
Unreliable service quality


Shifted focus to direct API integrations from trusted providers

Implementation Phase
Infrastructure Setup

Created generic Terraform module for AWS Secrets Manager
Refactored existing ChatGPT secret module to support multiple API keys
Prepared infrastructure to accommodate both Reed API (current) and Adzuna API (future)

Current Status

Reed API selected as primary integration
Infrastructure prepared for secure API key storage
Dependent on external API sources for job data
Adzuna API identified for future expansion

Next Steps

Complete Reed API integration
Monitor usage and performance
Plan Adzuna API integration based on requirements

Change Log - Internship Data API Integration
Lambda Function Updates (get_internship_data)
Removed Features

Removed Cognito custom attributes functionality - No longer reads custom:location, custom:search_radius, or custom:prefer_remote from user claims
Removed remote-only filtering - Eliminated all remoteOnly parameter logic and filtering
Removed user location preferences - Removed automatic user location fallback and useUserLocation parameter
Removed location type tracking - No longer tracks whether location came from query, user preference, or default

Added Features

Comprehensive filter support - Lambda now accepts and processes multiple filter parameters:

q or query - Search query for job titles, descriptions, and companies
location - Location-based filtering
limit - Results limit (maximum 500)
sources - Comma-separated list of data sources to use
salary_min - Minimum salary filter
salary_max - Maximum salary filter
employment_type - Job type filter (defaults to 'internship')


Filter pass-through to API functions - All filters are now passed to individual API fetch functions (internships, jsearch, reed, adzuna, linkedin)
Mock data filtering - Added client-side filtering for mock data to simulate API behaviour during development
Proper API parameter mapping - Each API function now correctly maps filters to the expected parameter names for real API calls

Implementation Details

Mock data filtering happens at source level before transformation
Real API implementations use URLSearchParams for clean parameter building
Each API function handles authentication appropriately (Bearer tokens, Basic auth, API keys)
Improved error handling with detailed S3 error logging

Frontend Integration (InternshipListings Component)
Added Features

API Integration - Component now fetches real data from Lambda function instead of using hardcoded data
Loading States - Added loading spinner whilst fetching internship data
Error Handling - Comprehensive error handling with retry functionality
Dynamic Filters - Industries and locations dropdowns now populated from actual API data
Data Source Badge - Shows which API source each job listing came from
Apply Functionality - Apply button now opens actual job application URLs in new tabs

Implementation Details

Uses native fetch instead of Amplify's API methods for reliability
Extracts API configuration from aws-exports.js
Transforms API response to match component's expected format
Calculates days since posting from posted_date field
Generates random match scores (60-100%) as placeholders
Maintains all original styling and animations

Data Mapping

jobId → id
title → title
company → company
location.city or location.display → location
is_remote → determines locationType (Remote/On-site)
salary.display → salary (with fallback formatting)
posted_date → calculated to postedDays
category → industry
apply_url → used in Apply button functionality

Testing Configuration
Provided comprehensive Lambda test events for AWS Console testing, including:

Basic queries without filters
Search query parameters
Location-based filtering
Multiple combined filters
CORS preflight requests
Unauthorised request scenarios

Notes

All filtering happens client-side for efficiency
Match scores are randomly generated placeholders (60-100%)
Component preserves all original UI/UX functionality
Error messages are user-friendly and actionable


24/07/2025
Here's the comprehensive changelog combining all achievements from this chat session:

# Changelog - Internship Listings Component

## Added
* **Custom checkbox implementation** - Replaced Amplify CheckboxField components with native HTML checkboxes for better styling control
* **Modal popup for internship details** - Added a full-screen overlay modal that displays when "See Details" is clicked
* **Filter warning message** - Added red error-style alert when users attempt to search without any filters
* **Pagination controls** - Implemented pagination with 10 items per page and page navigation buttons
* **Search functionality** - Added ability to search internships using keywords, location, and salary filters
* **Local filtering** - Added client-side filtering for industries, job types, remote work, and posting date
* **Sorting options** - Added ability to sort results by relevance, recent posts, or salary
* **Welcome state** - Added informative welcome message before first search
* **Console debugging** - Added console.log statements to help debug modal visibility issues

## Changed
* **Initial load behaviour** - Page no longer automatically fetches data on load; waits for user to search
* **Button functionality** - Changed "Apply Now" button on listings to "See Details" button that opens modal
* **Posted filter text** - Changed "Older" option to "Older than 30 days" for clarity
* **Location dropdown** - Removed "Exact location only" option, now starts with "Within 5 miles"
* **Header text** - Changed from displaying count ("Search 50 Internships & Junior Roles") to just "Search Internships & Junior Roles"
* **API integration** - Updated to properly format search parameters for Lambda function (keywords as 'q', salary conversion to annual)
* **Error styling** - Filter warning now uses red error styling to match other error notifications
* **Modal implementation** - Converted from CSS class-based to inline styles for better reliability

## Fixed
* **Checkbox border issue** - Attempted multiple CSS fixes for checkbox borders not resetting properly (ultimately led to custom checkbox implementation)
* **Salary validation** - Added validation to prevent negative salary values
* **Modal rendering** - Fixed JSX structure issues and ensured modal renders with proper z-index and positioning
* **Text colour in checkboxes** - Ensured all checkbox labels remain white against dark background
* **Compilation errors** - Resolved unterminated JSX contents error by fixing component structure

## Removed
* **Amplify CheckboxField** - Removed in favour of custom implementation due to styling limitations
* **Automatic API calls** - Removed initial data fetch on component mount
* **Card click functionality** - Removed ability to click entire card; only "See Details" button is clickable
* **Checkbox colour overrides** - Removed all purple checkbox styling attempts after deciding to keep default teal

## Technical Details
* Maintained consistent purple theme (#667eea, #764ba2) throughout
* Preserved dark glassmorphic design with blur effects
* Ensured UK spelling and grammar throughout the interface
* Modal uses position: fixed with backdrop blur for proper overlay effect
* Custom checkboxes styled with CSS for consistent appearance across browsers
* All user interactions provide appropriate feedback through hover states and transitions

27/02/2025

Lambda Function Refactoring

Removed disabled API integrations: Cleaned up Lambda function by removing code for 3 unused job APIs (Internships, JSearch, LinkedIn)
Optimised for active services: Retained only Reed and Adzuna API integrations, which are the only enabled services in Terraform
Reduced code complexity: Removed 3 fetch functions and 3 transform functions, improving maintainability
Updated configuration: Simplified environment variables and API configuration to reflect active services only

Mock Data Enhancements

Added comprehensive job descriptions: Updated all 25 job listings in both Reed and Adzuna mock data files with detailed, realistic descriptions
Maintained API structures: Preserved original data structures for both APIs to ensure Lambda transformation functions continue working correctly

Reed: camelCase naming, DD/MM/YYYY dates, simple location format
Adzuna: snake_case naming, ISO dates, nested objects with coordinates


Improved test data quality: Each listing now includes full job descriptions, responsibilities, requirements, and benefits sections

Frontend Modal Analysis

Identified job description display: Confirmed that the React component has infrastructure to display job descriptions in the modal
Located placeholder content: Found that modal currently shows placeholder text instead of actual job descriptions
Verified data availability: Confirmed job description data is properly passed to modal component and ready for display

Overall Impact

Improved performance: Reduced Lambda package size and execution time by removing unused code
Better testing capabilities: Enhanced mock data provides realistic testing scenarios
Clearer codebase: Removed approximately 40% of Lambda code related to disabled services
Future-ready: Simplified structure makes it easier to add new job APIs if needed

31/07/2025
Change Log - CV Compatibility Feature for Internship Listings
Added

CV Compatibility Check Feature: Implemented a new feature allowing users to check how well their uploaded CV matches specific internship positions
Check CV Compatibility Button: Added a green gradient button in the job details modal that triggers the compatibility analysis
Compatibility Analysis Section: Created a new section within the job details modal that displays:

Compatibility score with progress bar visualisation (matching CV Assistance page design)
Analysis summary with blue card styling and hover effects
Matching strengths section showing skills that align with the position
Areas for improvement highlighting missing skills or experience


Integration with CV Analysis Data: The feature reads the user's latest CV analysis from localStorage to perform compatibility checks
Error Handling: Added appropriate error messages when no CV is uploaded or when the compatibility check fails
Loading States: Implemented loading indicators whilst the compatibility analysis is processing

Modified

Modal State Management: Updated the modal's close function to reset compatibility-related states
Import Statements: Added getCurrentUser to the auth imports for accessing user-specific CV data
Button Layout: Modified the action buttons section to conditionally show the compatibility button

Removed

Match Score Indicators from Listing Cards: Removed the percentage circles from internship listing cards
Match Score Bar: Removed the coloured indicator bar from the left side of listing cards

Technical Implementation

Added new state variables: showCompatibility, compatibilityResult, isCheckingCompatibility, and compatibilityError
Created handleCheckCompatibility async function to manage the compatibility checking process
Added getCompatibilityColor and getCompatibilityLabel helper functions for score visualisation
Styled all compatibility feedback sections to match the CV Assistance page design with blue boxes and centre-aligned text

Notes

The API endpoint cv_job_compatibility needs to be configured in AWS for the feature to function
The compatibility analysis appears within the existing job details modal rather than as a separate popup
All styling follows the established design pattern from the CV Assistance page for consistency

03/08/2025
No, I missed a few things. Here's the complete changelog:

# Changelog - Internship Listings & CV Compatibility Feature

## Version 1.0.0 - CV Job Compatibility Integration

### Added
- **CV Compatibility Check Feature**: New functionality allowing users to check their CV compatibility against job listings
  - Integrated with existing ChatGPT analysis Lambda function
  - Real-time compatibility scoring (0-100)
  - Detailed analysis breakdown including skills alignment, experience relevance, and recommendations
  - Custom prompt system for thorough UK-focused CV analysis

### Modified

#### Internship Listings Page
- **Modal Layout Enhancement**: Implemented side-by-side layout for job details and CV compatibility analysis
  - Modal expands from 800px to 1400px when compatibility check is activated
  - Smooth transition animation for better user experience
  - Job details remain on left, compatibility analysis appears on right
  
- **Button Repositioning**: 
  - Moved action buttons (Apply Now, Check CV Compatibility) below the job title
  - Centred title and company name at top of modal
  - Removed redundant Close button from modal centre
  - Adjusted X button position in close button for better alignment

- **Compatibility Display**: 
  - Added colour-coded sections for different analysis components:
    - Green for key matches
    - Red for areas for development
    - Purple for recommendations
    - Blue for analysis summary
  - Progress bar visualisation for compatibility score
  - Removed emoji icons from compatibility analysis
  - Added hover effects on analysis cards

#### Lambda Function Updates
- **Environment Variable Support**: Modified Lambda function to accept custom prompts via environment variables
  - Removed hardcoded CV analysis prompt
  - Added support for runtime prompt override via `systemPrompt` parameter
  - Maintains backward compatibility with existing implementations
  - Added `CHATGPT_SYSTEM_PROMPT` environment variable requirement

- **Terraform Configuration**: Updated to include new environment variables
  - Added prompt configuration in infrastructure as code
  - Maintained existing DynamoDB and S3 integrations

#### API Integration
- **Endpoint Configuration**: 
  - Updated to use existing `chatgpt_analysis` endpoint instead of creating new endpoint
  - Fixed endpoint path construction to include API name suffix
  - Added proper S3 URI handling for CV retrieval
  - Modified request body structure to match Lambda expectations

- **Compatibility Analysis Prompt**: Implemented comprehensive UK-specific prompt including:
  - Skills alignment analysis
  - Experience relevance assessment
  - Qualifications matching
  - Cultural fit indicators
  - Entry-level considerations for internships
  - British English spelling requirements

#### CV Upload Process
- **S3 URI Storage**: Added localStorage save for S3 URI when CV is uploaded
  - Enables cross-page CV reference for compatibility checks
  - Stores using user-specific key pattern: `cv_latest_s3uri_${currentUserId}`

### Technical Improvements
- **Error Handling**: 
  - Enhanced error messages for missing CV scenarios
  - Added specific error for missing S3 URI
  - Improved authentication error handling
  
- **State Management**: 
  - Added `showCompatibility` state for UI control
  - Implemented loading states during analysis
  - Proper cleanup of compatibility data on modal close

- **JSON Response Parsing**: 
  - Updated to handle new structured JSON format from ChatGPT
  - Added try-catch for JSON parsing with fallback values
  - Property name conversion from snake_case to camelCase where needed

### Bug Fixes
- Fixed "CV file location not found" error by implementing S3 URI storage
- Resolved CORS policy blocking issues with correct API endpoint construction
- Fixed property name mismatches (camelCase to snake_case conversion)
- Corrected `identityId` retrieval from auth session
- Fixed modal close button X positioning

### UI/UX Improvements
- Consistent colour scheme across all components
- Responsive design maintained for side-by-side layout
- Loading indicators during CV analysis
- Clear error messaging for better user guidance
- Smooth animations and transitions

### Dependencies
- No new dependencies added
- Utilises existing AWS Amplify storage and authentication services
- Leverages current ChatGPT analysis infrastructure

This update provides a seamless integration between CV analysis and job listings, allowing users to make more informed decisions about which positions to apply for based on AI-powered compatibility assessments, all whilst maintaining British English standards throughout the application.


09/08/2025
Fixed Lambda Syntax Error ✅

Lambda was broken due to syntax error
Now fully operational


Switched from Mock Data to Real APIs ✅

Reed API: Working and returning real internship data
Adzuna API: Fixed by removing problematic content_type parameter


Implemented Secrets Manager Integration ✅

Lambda now fetches API credentials from AWS Secrets Manager
API keys are properly hidden/redacted in logs


Key Issues Resolved:

Fixed empty search query bug (was causing +internship)
Identified that high salary ranges (£100k+) return few/no internships
Added better error handling to diagnose API issues



Current Status:

Both APIs are working and returning real job data
Security is improved with proper secret management
Ready for production use

Recommendations:

Use realistic salary ranges (£15k-£35k for internships)
Add IAM policy attachments for Secrets Manager access (provided in terraform code)
Consider implementing rate limiting/caching for production



14/08.2025
Summary of Adzuna Job Enhancement Implementation
Problem Solved

Original Issue: Adzuna API only provides truncated job descriptions
Solution: Created an EC2-based service that fetches full job descriptions on demand

Architecture Built
Frontend (React) 
    ↓ POST request
Controller Lambda (job_details)
    ↓ Routes based on source
Reed Lambda / Adzuna Lambda
    ↓ (Adzuna only)
EC2 Service (t2.micro)
    ↓ Data retrieval
Adzuna Website
Components Created

EC2 Data Service

t2.micro instance running Node.js/Express
Simple HTML parser for data extraction
Listening on port 3000
Managed by PM2 for reliability


Adzuna Lambda

Receives job data from controller
Calls EC2 service at private IP (10.0.2.40)
Returns enhanced job with full description


Controller Lambda

Routes requests to appropriate job fetcher
Handles both Reed (direct API) and Adzuna (needs enhancement)
Provides unified response format


Frontend Integration

Added full description fetching to job modal
Shows loading state while fetching
Displays "Full Description Loaded" badge when complete



Key Fixes Applied

Data Retrieval: Implemented HTML parsing approach for better reliability
Lambda Routing: Fixed source matching (reed-api vs reed, adzuna-api vs adzuna)
URL Format: Corrected Adzuna URL construction (from tracking URL to proper details URL)
Request Validation: Ensured Reed doesn't require redirectUrl

Current Status
✅ Reed jobs: Full descriptions via direct API
✅ Adzuna jobs: Full descriptions via EC2 service
✅ Both sources return consistent format for frontend display
✅ Cost-effective solution using t2.micro (free tier eligible)
The system successfully enhances truncated Adzuna job descriptions by retrieving the full content, while maintaining fast performance for Reed jobs that already have complete data.

21/08/2025
Changelog - Internship Listings Component
Added

Save/Bookmark Functionality - Users can now save listings for later reference with bookmark icons on both listing cards and detail modal views. Saved listings persist across sessions using localStorage
CV Compatibility Scoring - Integrated compatibility checking that analyses uploaded CVs against job listings, displaying match percentages as circular progress indicators on saved listings
Persistent Search State - Search queries and results are now saved to sessionStorage, allowing users to return to their previous search when navigating back to the page

Changed

Simplified Search Interface - Replaced complex multi-filter system with a single keyword search bar that accepts multiple search terms (e.g., "Manchester, computing")
Enhanced Search Algorithm - Implemented intelligent filtering that ensures only listings matching ALL search keywords are displayed, searching across job titles, locations, descriptions, and requirements
Improved UI Alignment - Redesigned search bar with proper height matching and alignment with the search button for a cleaner, more professional appearance

Removed

Advanced Filters - Removed location distance selector, industry checkboxes, job type filters, salary range inputs, and posted date filters to streamline the user experience
Redundant UI Elements - Moved example search text from above the search bar into the input placeholder for a cleaner interface

Changelog - User Profile & Login Components
Version: Location Field Removal Update

Login Component
Removed the location field entirely from the signup process. This includes deletion of the 'custom:location' form field, all associated CSS styling, and adjustment of the signup container height from 650px to 550px to maintain proper proportions.
User Profile Component
Location Field Removal
Completely removed the location input field from the profile information section and updated the save functionality to exclude location from updatable fields.
Avatar Initial Positioning
Fixed the centring issue for the letter in the avatar circle using absolute positioning with transform translate. Added manual adjustment capability through CSS calc() function with a current 3px upward offset that can be modified as needed.
Layout Improvements
Increased the Profile Information card's minimum height to 450px to align with the combined height of the Account Information and Delete Account sections, creating better visual balance across the page.
Information Notice Card
Added a new compact information card to fill the space previously occupied by the location field. The card uses centred text across two lines to explain that personal details can be updated whilst email addresses remain permanent for security and data integrity purposes. Styled with a soft blue background and reduced padding for a cleaner appearance.

Technical Notes
All changes maintain existing functionality without breaking the authentication flow. The interface uses UK English throughout and preserves responsive design across all screen sizes.
User Impact
The registration process is now simpler with one less required field, and users have clearer information about which account details can be modified. The visual consistency and alignment across the profile page have been significantly improved.

CHANGELOG - Saved Listings Feature Implementation
State Management Additions
Added six state variables for saved listings functionality: showSavedListings controls section visibility, showSaveNotification manages the save popup, savedListingTitle stores the notification text, currentUserId enables user-specific storage, savedListings maintains the saved items map, and compatMap preserves compatibility scores.
Core Functionality
Enhanced toggleSaveListing Function
Now saves complete listing data including description, requirements, and metadata. Automatically displays the saved section on first save and triggers a 3-second notification. Uses localStorage with user-specific keys (saved_listings_[userId]) for data isolation.
Data Persistence
Implemented localStorage persistence that loads on component mount and synchronises across browser tabs via storage event listeners. Compatibility scores persist alongside saved listings.
UI Components
Search Bar Integration
Added a toggle button beside the Search button showing "View Saved (X)" or "Hide Saved (X)" with item count. Uses green gradient styling when active, transparent green when inactive.
Saved Listings Section
New collapsible section between search bar and welcome message displaying full-size listing cards with complete functionality. Cards feature red removal buttons, preserved compatibility scores, green "SAVED" badges, and functional "See Details" buttons that open the standard modal.
Save Notification
Fixed-position popup appearing on save, displaying the listing title with green gradient styling and 3-second auto-dismiss animation.
Layout Corrections
Reorganised rendering order so the Welcome message always appears above Saved Listings. Standardised 2rem spacing between all sections. Section auto-hides when the last saved item is removed.
Modal Integration
Updated handleInternshipClick to accept saved listings by constructing complete listing objects with sensible defaults, ensuring full modal functionality including compatibility checking and description loading.
Text Improvements
Clarified toggle button text from "Show/Hide (X)" to "View Saved/Hide Saved (X)" for better user understanding.


22/08/2025

Deploying React App to AWS S3 + CloudFront
What we built:

React app hosted on S3 as static website
CloudFront CDN for HTTPS and performance
Custom domain (campus2career.co.uk) via Route 53
API Gateway + Lambda backend with Cognito authentication

Initial Setup Steps:
1. Prepared React app:

Created .env.production with production URLs
Updated OAuth redirects from localhost to campus2career.co.uk
Ran npm run build to create production files

2. Created S3 bucket:

Bucket name: campus2career.co.uk
Enabled static website hosting
Index document: index.html
Error document: index.html
Added bucket policy for public read access
Uploaded all files from build folder

3. Set up CloudFront:

Created distribution pointing to S3 website endpoint
Added SSL certificate from ACM (free)
Set alternate domain names: campus2career.co.uk, www.campus2career.co.uk
Added error pages (403→index.html, 404→index.html) for React Router

4. Configured Route 53:

Created A records for root and www domains
Pointed both to CloudFront distribution as aliases

5. Fixed API CORS issues:

Updated Lambda functions to return Access-Control-Allow-Origin: '*'
Deployed Lambda changes
Manually deployed API Gateway stages (critical step!)

Common Issues We Hit:

CloudFront origin had wrong S3 endpoint (had suffix -melp97m957s)
API Gateway changes weren't deployed to prod stage
CORS headers were set to localhost instead of production domain
Cognito callback URLs needed production domains added



COMMANDS FOR DEPLOYMENT 

npm run build

# Deploy to S3
aws s3 sync build/ s3://campus2career.co.uk --delete

# Invalidate CloudFront cache to see changes immediately
aws cloudfront create-invalidation --distribution-id E2EAQWJ6QY5DK7 --paths "/*"



Problems Identified:

Job titles showing as "Untitled" on HomePage
No job descriptions in the modal popup
No CV compatibility feedback displaying
Modal component duplicated unnecessarily

Solutions Implemented:
1. Created Unified Modal Component

Merged two modal components into one JobDetailsModal
Added readOnly prop to control interactive vs read-only modes
Removed duplicate code and simplified component structure

2. Fixed Data Flow

HomePage fetches data via fetchUserStats() → passes to ListingsDisplay as preloadedJobs
Stopped ListingsDisplay from fetching its own data (removed redundant API calls)
Data now flows: Backend → HomePage → ListingsDisplay → Modal

3. Updated Backend Lambda

Added missing fields: description, requirements, industry, locationType
Fixed fullAnalysis extraction for CV compatibility data
Mapped jobDetails.title to jobTitle in response
Properly structured scoreDetails object with all CV analysis fields

4. Fixed Frontend Data Mapping

Changed job.title to job.jobTitle in ListingsDisplay transformation
Properly mapped scoreDetails structure for compatibility display
Added fallbacks for various field name formats (key_matches vs keyMatches)

5. Deployment Setup

Build command: npm run build
S3 sync: aws s3 sync build/ s3://campus2career.co.uk --delete
CloudFront invalidation: aws cloudfront create-invalidation --distribution-id E2EAQWJ6QY5DK7 --paths "/*"

The core issue was incomplete data from the backend and incorrect field mapping in the frontend.