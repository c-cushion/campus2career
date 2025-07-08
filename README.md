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

11/06/2025

I've updated the header bar color to #2e3a46. Here's a summary of what you've done in this chat:

Added a logo to the NavigationBar component - Positioned on the far left of the header bar
Placed the logo file - Added campus2career_logo.png to the public folder
Configured logo styling - Set to 50px height with clickable functionality to navigate home
Maintained existing layout - Logo on left, "Campus2Career" text centered, auth buttons on right
Corrected the header color - Changed from #2C3E50 to #2e3a46 (your correct dark blue-gray color)
Logo is permanently visible - Shows regardless of authentication state

The NavigationBar now has a professional look with your logo always visible in the top left corner of the dark header bar.

AWS Secrets Manager Error

You encountered a 500 error when trying to use ChatGPT from your React app in AWS
Error message: "Secrets Manager can't find the specified secret value for staging label: AWSCURRENT"
I provided troubleshooting steps:

Verify secret exists in AWS Secrets Manager
Check for exact secret name match in code
Ensure correct AWS region configuration
Verify IAM permissions for the service role
Check if secret was deleted but not restored


Included example code snippets for retrieving secrets and IAM policy configuration
Suggested debugging commands using AWS CLI

Terraform NAT Gateway Boolean Variable

You asked how to pass a boolean value (false) for NAT Gateway creation via command line
I provided the correct command: terraform apply -var="create_nat_gateway=false"
Also covered alternative methods:

Using multiple -var flags
Using terraform.tfvars files
Using environment variables (TF_VAR_)
Using -auto-approve flag


Included example Terraform variable definition and usage in resource configuration

Initial Issue: Invalid Count Argument

Problem: count value in aws_iam_role_policy_attachment couldn't be determined until apply
Cause: module.secrets.access_policy_arn was a computed value not known during plan phase
Solution: Added a boolean flag is_chatgpt_lambda to control policy attachment instead of checking ARN value

NAT Gateway Cost Issue

Problem: NAT Gateway costs £50/month but only needed 5% of the time
Current Setup: NAT Gateway used for Lambda functions to call external IPs
Solutions Discussed:

Manual on/off with Terraform variables
NAT Instance alternative (£3.80/month)
Automated scripts for starting/stopping
Lambda-based auto-shutdown
SSM Session Manager (for SSH only)



Implementation of Boolean Flag for NAT Gateway

Added enable_nat_gateway variable (defaults to true)
Modified resources to use conditional count:

aws_eip.nat_eip
aws_nat_gateway.nat_gw
aws_route.private_internet


Key Finding: Resources automatically use new NAT Gateway after recreation without manual changes
Note: VPC Endpoint for Secrets Manager continues working without NAT

Usage Pattern

terraform apply -var="enable_nat_gateway=false" to destroy NAT (save money)
terraform apply -var="enable_nat_gateway=true" to recreate NAT when needed
Route tables automatically update with new NAT Gateway ID
Lambda functions regain internet access without modification

19/06/2025

Session Summary - CV Assistance Component Development
Initial Requirements

Merged two separate components (FileManager.js and CvAssistance.js) into a single unified component
Maintained all existing CV Analysis functionality without alterations
Integrated file management features below the CV analysis section

Key Features Implemented
1. Unified Upload Flow

Removed duplicate file upload functionality from File Manager
CV drag & drop area now handles all file uploads
Clear visual feedback when file is selected (green checkmark + filename display)
Files automatically appear in "Your Files" section after "Upload & Analyse" button is clicked

2. File Type Validation

Restricted uploads to PDF and Word documents only (.pdf, .doc, .docx)
Added file size validation (5MB limit)
Error notifications for invalid file types or oversized files
Validation works for both drag & drop and file selection

3. File Management Integration

Replaced "Recently Uploaded" section with integrated "Your Files" list
Made file list scrollable with 200px max height
Added alternating row colors for better readability
Removed unnecessary "Share Link" functionality

4. AWS S3 Download Fix

Diagnosed and fixed download functionality issue
Updated code to work with AWS Amplify v6 API structure
Changed from result.body.blob() to downloadData().result pattern
Successfully implemented file downloads with proper blob handling

5. UI/UX Improvements

Consistent styling throughout (colors, padding, borders)
Added upload date/time display for each file (format: "19 Jun 2025, 19:23")
Maintained original color scheme (#3498DB for primary, #E74C3C for delete, etc.)
Clean, professional appearance matching the original CV Assistance design

6. Code Cleanup

Removed all S3 connection testing code and debug logs
Fixed component structure and function ordering
Resolved ESLint errors and compilation issues
Cleaned up unnecessary console logs for production readiness

Final Result
A fully functional CV Assistance page where users can:

Drag & drop or select CV files (PDF/Word only)
See selected file before upload
Upload and analyze CVs with one click
View all uploaded files with timestamps
Download or delete files from S3 storage
All within a single, cohesive interface

21/06/2025

Session Summary - CV Assistance Implementation
Lambda Function Development

Created Lambda function for CV analysis using ChatGPT API
Integrated AWS SDK v3 for Secrets Manager and S3 access
Added support for parsing multiple file formats:

PDF files using pdf-parse library
Word documents (.docx) using mammoth library
Limited support for older .doc files


Implemented UK English spelling and grammar in ChatGPT prompts
Added structured response format (STRUCTURE, CONTENT, KEYWORDS, SCORE)
Updated Lambda to handle both legacy format and new S3 URI format for flexibility

Terraform Infrastructure Updates

Modified the api-lambda module to support conditional S3 permissions
Created separate iam.tf file to organize IAM policies
Added enable_s3_read_access flag to control S3 permissions per Lambda
Configured Lambda to use private subnet for VPC routing through NAT Gateway
Set up proper IAM policies for S3 bucket access (s3:GetObject on private/* path)

Frontend CV Assistance Integration

Successfully merged FileManager and CV Assistance components
Implemented single upload flow where CV analysis happens through the main drag & drop area
Added real-time CV analysis feedback display with:

Structure assessment
Content quality evaluation
Keywords and ATS optimization tips
Dynamic ATS score (0-100) with visual progress bar


Updated to use S3 URI format for better file tracking
Fixed API endpoint configuration to use chatgpt_analysis API
Resolved environment variable issues for API endpoint URL

File Processing Workflow

Established complete flow: Upload → S3 → Lambda → ChatGPT → Feedback Display
Added file type validation (PDF, .doc, .docx only, 5MB limit)
Implemented proper error handling and user notifications
Files are stored in S3 with proper user isolation (private/identityId/filename)

Bug Fixes & Improvements

Fixed download functionality for AWS Amplify v6
Resolved file reading issues by adding document parsing libraries
Fixed CORS and API Gateway 404 errors
Added comprehensive error logging for debugging
Implemented backwards compatibility for different request formats

Final Result
A fully functional CV analysis system where users can:

Upload CVs through drag & drop interface
Receive AI-powered feedback on structure, content, and keywords
Get an ATS compatibility score
Manage uploaded files (view, download, delete)
All with UK English feedback and proper security/authentication

25/06/2025

Summary of Changes to CV Assistance Component
Changes Made:

Left-aligned feedback text - Added textAlign="left" to feedback text components for better readability
Structure feedback with line breaks - Modified the structure feedback display to show each sentence on a new line:

Added style={{ whiteSpace: 'pre-line' }} to preserve line breaks
Used .replace(/\. /g, '.\n\n') to add double line breaks after each sentence
Complete change: <Text color="#647686" textAlign="left" style={{ whiteSpace: 'pre-line' }}>{cvFeedback.structure.replace(/\. /g, '.\n\n')}</Text>


Dynamic file manager scroll behavior - Made the file list container responsive to prevent layout issues:

Problem solved: When AI feedback is displayed, it expands the page height, leaving a large empty space below the file manager
Solution: Implemented dynamic height calculation that adapts to available viewport space
Key features:

Uses calc(100vh - 600px) to automatically calculate available height based on screen size
Shows up to 3 files without scrolling when space is limited
Enables scrollbar only when needed (more than 3 files)
Includes minHeight: '120px' to ensure minimum visibility
The 600px offset accounts for header, upload area, and feedback sections


Result: File manager expands/contracts based on screen size and content, eliminating awkward blank spaces

26/06/2025
Navigation Bar Enhancements

Added gradient background (changed back to solid #2e3a46 to match logo)
Added hover effects on logo and brand text with scale animations
Enhanced authentication buttons with rounded corners and transitions
Sign In button: transparent with white border
Create Account button: purple gradient with shadow
Navigation links: hover effects with color change to purple and subtle lift

Footer Enhancements

Changed color to match header (#2e3a46)
Added gradient purple decorative line
Added "Privacy Policy" and "Terms of Service" links with hover effects
Enhanced typography with better spacing
Removed "Contact Us" link and gradient text on "OpenAI GPT-4o"

HomePage Enhancements

Welcome card with purple gradient background and white text
ATS Score card with color-coded progress bar (green/orange/red)
Activity cards with emoji icons and hover lift effects
Recommended internships with colored borders and enhanced hover animations
CV Tips with emoji icons and slide animations
Changed "Your CV Score" to "Your ATS Score"
Updated navigation to redirect to CV Assistance page

Account Details Page Enhancements

Profile header with purple gradient and larger avatar (90px)
Emoji icons for form fields (📧, 👤, 👥, 📍)
Responsive grid layout (side-by-side on desktop, stacked on mobile)
Account Information cards with individual styling
Enhanced delete account section with professional warnings
Centered Save/Cancel buttons
Loading state with spinner
Smooth animations and transitions throughout

Landing Page Enhancements

Hero section with purple gradient and floating animated circles
Added two CTA buttons: "Get Started" and "Learn More"
Enhanced "How It Works" cards with gradient top borders and hover effects
Emoji icons in gradient circles for each step
Removed statistics section (500+ Internships, etc.)
Removed "Ready to Start Your Journey?" CTA section

Login/Create Account Page Enhancements

Added logo to header with click functionality
Title section with purple gradient ("Welcome Back!" / "Join Campus2Career")
Enhanced form styling with purple focus states
Fixed password show/hide button positioning and styling
Cancel button changed to gray color for better visibility
Footer matching other pages with links
Custom CSS for all Amplify components
Help text directing users to switch between sign in/create account

Listings Page Creation

Complete internship listings page with search and filters
Industry and location dropdowns
Sort by Relevance/Most Recent
Internship cards with company info, salary, and match percentage
Color-coded match scores (green/orange/red)
Apply Now buttons
Responsive design

General Improvements Across All Pages

Consistent color scheme (purple gradients: #667eea to #764ba2)
Modern rounded corners (8px-30px)
Professional shadows and depth effects
Smooth transitions (0.2-0.3s)
Responsive layouts
Consistent spacing and padding
No emojis in navigation bar
All components use AWS Amplify UI React

Technical Updates

Fixed imports and component names
Added Grid component imports where needed
Updated routing in App.js
Removed Test page/component
Fixed gap between header and navigation (attempted but kept original)

28/06/2025
Landing Page Enhancements

✅ Animated Background: Added full-page purple gradient (#667eea to #764ba2) with 5 floating animated bubbles
✅ Hero Section: Added glassmorphism hero box behind "AI-Powered Internship Platform" text
✅ Visual Consistency: Extended animated background to cover entire page while maintaining transparent sections
✅ Enhanced Cards: Made "How It Works" cards semi-transparent with backdrop blur effects

Login/Sign-Up Page Major Overhaul

✅ Animated Background: Implemented same purple gradient with floating bubbles as landing page
✅ Glassmorphism Effects: Added semi-transparent header, title section, and footer with backdrop blur
✅ Enhanced Styling: Improved form container with better spacing (increased width to 500px)
✅ Visual Cohesion: Matched design language with landing page for consistent user experience

Form Field Improvements

✅ Consistent Input Styling: Applied uniform styling to ALL input types (email, password, first name, last name, location, verification code)
✅ Thicker Borders: Upgraded all inputs from 2px to 3px borders for better visibility
✅ Enhanced Curves: Increased border radius from 8px to 12px for modern appearance
✅ Purple Focus States: Implemented consistent purple border and shadow effects on focus
✅ Cross-Page Compatibility: Ensured styling works on both sign-in and sign-up screens

Password Field Enhancements

✅ Height Consistency: Standardized password input and show/hide button to 52px height
✅ Border Alignment: Fixed border connection between password field and visibility toggle
✅ Curved Edges: Added proper border radius (12px left/right) to both password elements
✅ Thickness Matching: Ensured show/hide button border matches input field thickness (3px)
✅ State Consistency: Fixed styling to remain identical whether password is hidden or visible

UI/UX Fixes

✅ Double Border Removal: Eliminated internal Amplify container borders creating nested box appearance
✅ No Animation Conflicts: Prevented unwanted "springing" or transform effects on focus
✅ Form Container: Added 3px white border to main form for better definition against animated background
✅ Z-Index Management: Proper layering to ensure content appears above animated background
✅ Responsive Design: Maintained mobile compatibility throughout all enhancements

Technical Improvements

✅ CSS Optimization: Comprehensive CSS overrides for Amplify UI components
✅ Cross-Browser Compatibility: Ensured consistent appearance across different browsers
✅ Performance: Lightweight animations that don't impact page performance
✅ Maintainability: Clean, organized CSS structure for future updates

Visual Design System

✅ Color Consistency: Purple gradient theme (#667eea to #764ba2) throughout
✅ Typography: Consistent font sizing and weights across all form elements
✅ Spacing: Uniform padding and margins for professional appearance
✅ Modern Aesthetics: Glassmorphism effects, rounded corners, and smooth transitions

UI/UX Improvements
Login Page

Fixed double border issue around form inputs
Unified password field design - Extended password input to meet show/hide button with a clear border distinction
Fixed input field spacing - Equalized left/right padding for all form fields
Updated header/footer colors - Changed to solid #2e3a46 to match other pages
Centered form elements - Adjusted positioning with -1.25rem margin to properly center email/password fields
Updated cancel button - Matched styling with sign-in button (purple gradient)
Updated bottom text background - Changed to translucent white (rgba(255,255,255,0.1)) to match welcome text

Landing Page

Enhanced card gradient lines - Updated to vibrant colors with glow effects for better visibility:

Card 1: Gold-to-coral gradient
Card 2: Cyan-to-blue gradient
Card 3: Pink-to-red gradient


Reduced spacing - Decreased gap between hero section and "How It Works" section

Homepage

Added animated bubble background - Implemented purple gradient background with floating bubble animations
Updated card themes - Changed all cards to dark semi-transparent theme (rgba(30, 35, 45, 0.85))
Fixed welcome card visibility - Resolved contrast issues against purple background
Updated ATS score card - Dark theme with purple gradient "Improve" button
Styled activity cards - Added translucent colored backgrounds matching icon colors
Updated internship cards - Dark backgrounds with hover effects
Enhanced CV tips cards - Blue translucent backgrounds with interactive elements

Navigation Bar

Updated background color - Changed from white to #2e3a46 to match header
Styled navigation buttons - Added purple gradient effect matching "Improve" button style
Fixed header/nav gap - Wrapped both sections in single container to eliminate purple strip
Maintained consistent dark theme throughout navigation elements

Technical Fixes

Resolved CSS specificity issues with Amplify components
Fixed JSX structure errors in NavigationBar component
Improved component nesting and proper tag closures

NavigationBar Component Changelog
Initial Issues Fixed

Fixed syntax errors: removed duplicate "Internship Listings" text and extra > symbol
Corrected mismatched JSX tags: changed </View> to </Flex> to properly close component

Design Consolidation

Combined header and navigation into single bar: Merged the previously separated header (logo, brand name, auth buttons) and navigation links into one unified navigation bar
Removed visual gap: Eliminated unnecessary spacing between header and navigation sections

Layout Restructuring

Restored original button styling: Kept gradient backgrounds, shadows, and hover effects on navigation buttons
Repositioned navigation buttons: Moved page navigation buttons (Account Details, CV Assistance, Internship Listings) to display underneath the Campus2Career brand name
Centered brand name: Campus2Career text is centered in the navigation bar

Logo Adjustments

Increased logo size: Changed from 90px to 120px height (later adjusted to 100px)
Added vertical positioning: Implemented top: 22.5px for logo placement
Moved auth buttons further from edge: Changed right position from 2rem to 4rem

Responsive Design Implementation (Later Removed)

Initially added responsive behavior for mobile/half-screen views
Implemented window width detection and dynamic styling
Later removed all responsive logic per user request

Tagline Addition

Added tagline: "Smarten Your Search. Sharpen Your CV."
Final positioning: Text displays to the right of the logo in a stacked format (two lines)
Consistent display: Tagline always shows in the same position regardless of screen size

Final State

Single unified navigation bar with fixed layout
Logo (100px height) on the left with tagline to its right
Campus2Career centered
Navigation buttons below the brand name
Sign Out/Sign In buttons on the right
No responsive behavior - same layout on all screen sizes

29/06/2025
UI/UX Updates Changelog
Navigation Bar

Enhanced landing page header: Increased navigation bar height to 140px (customisable) when not authenticated to better accommodate the logo
Added conditional sizing: Navigation bar now adapts size based on authentication state

Login Page

Unified branding: Updated login page to use the exact same logo layout as NavigationBar (100px height, consistent positioning)
Added tagline: Included "Smarten Your Search. Sharpen Your CV." tagline matching main navigation

Account Details/User Profile Page

Dark theme implementation: Added animated purple gradient background with floating bubbles
Card redesign: All cards now use dark semi-transparent style with backdrop blur
Improved readability: Changed delete account section text from red to white for better contrast
Removed emojis: Cleaned up all emoji usage throughout the page
Danger zone styling: Red-tinted background with clear visual warning indicators

CV Assistance Page

Consistent theming: Added animated background matching other pages
AI feedback styling: Styled to match homepage CV Tips (blue containers with dark boxes)
Upload area improvements:

Fixed centring issues for plus and tick icons
Replaced circular ovals with rounded rectangle boxes
Updated button styles (purple gradient for upload/download, red gradient for delete)


Alert notifications: Dark semi-transparent backgrounds with coloured borders for better readability

Internship Listings Page

Dark theme application: Implemented consistent dark theme with animated background
Search bar redesign:

Removed unnecessary search button (instant search on type)
Extended search bar to full width
Dark semi-transparent backgrounds for all inputs


Filter improvements:

Sort buttons in dedicated dark container
Removed placeholder options from dropdowns
Enhanced dropdown styling where browser-supported


Card styling: Dark theme with hover effects and match score indicators

Landing Page

Dark theme consistency: Updated all white boxes to use same dark colour scheme (rgba(30, 35, 45, 0.85))
Unified design: Hero section and step cards now match the dark theme of authenticated pages

Global Improvements

Consistent colour scheme: Purple gradient backgrounds with floating animation effects
Enhanced contrast: White text on dark backgrounds throughout
Improved hover effects: Cards lift with enhanced shadows
Button standardisation: Purple gradient for primary actions, red gradient for destructive actions
Accessibility: Maintained proper contrast ratios for text readability


# Change Log - CV Analysis DynamoDB Integration

## 29 June 2025

### Database Infrastructure

Created DynamoDB table `cv-analysis-results` with pay-per-request billing to store CV analysis results. The table uses userId as partition key and timestamp as sort key, with 30-day TTL enabled for automatic cleanup.

### Lambda Functions

Modified the existing CV analysis Lambda to automatically store ChatGPT results in DynamoDB after parsing the response into structured sections (Structure, Content, Keywords, Score). Added environment variable `CV_ANALYSIS_TABLE_NAME` to configure the table name.

Created a new Lambda function `get-cv-results` to retrieve stored analyses. This function supports querying for the latest result or all results for a specific file, with results filtered by the authenticated user's ID.

### API Configuration

Deployed new API Gateway endpoint at `/results` with Cognito authentication. The API supports query parameters for filtering by filename, limiting results, and retrieving only the latest analysis.

### IAM Permissions

Configured appropriate read and write permissions for both Lambda functions. Resolved initial permission errors by correcting the IAM role name parsing in Terraform.

### React Integration

Created two API functions for the React application: `getLatestCVResult()` and `getAllCVResultsForFile()`. These follow the existing authentication pattern and are configured in aws-exports.js.

### Issues Resolved

Fixed Lambda dependency errors by ensuring mammoth and other required packages were included in the Lambda layer. Addressed Windows compatibility issues in Terraform by removing Linux-specific commands.

### Result

The CV analysis system now stores all analysis results in DynamoDB, enabling historical tracking and retrieval of scores and feedback. The infrastructure supports future enhancements such as progress tracking and comparative analysis.


Major Features Added
1. Dynamic CV Analysis Integration

Homepage Integration

Integrated real-time CV analysis scores from DynamoDB
Dynamic colour-coding based on score ranges:

Green (#2ECC71): Score ≥ 80 (Excellent)
Orange (#F39C12): Score ≥ 60 (Good)
Red (#E74C3C): Score < 60 (Needs Work)


Display of last analysed filename
Loading states whilst fetching scores


AI Feedback Display

Three feedback sections (Structure, Content, Keywords) with real AI-generated content
Feedback text formatting with proper line breaks (2 new lines per sentence)
Truncation removed to show full feedback
Card size swap - AI Feedback section now larger (2fr) than Internships (1fr)



2. CV Assistance Page Enhancements

Score Display Matching Homepage

Colour-coded progress bar
Dynamic labels (Excellent/Good/Needs Work/Not Analysed)
Centred score display with large font


File Manager Improvements

Score tracking for each uploaded file with mini progress bars
Files sorted by most recent upload date (newest first)
Error message display for failed analyses
Persistent score and error storage using localStorage
Left-aligned error messages under file info


Analysis Feedback

Centred headers with left-aligned feedback text
Proper line break formatting between sentences
Display of currently analysed filename under score



3. User Authentication & Data Isolation

Enhanced Login Component

Unconfirmed user detection and handling
Email verification modal for unconfirmed accounts
Proper error messages:

"Account not found" for deleted users
Clear guidance to create new account


Auto-resend verification codes
User data clearing on login/logout


User-Specific Data Storage

Implemented getUserStorageKey() for isolated data storage
Each user's CV data stored with unique user ID
No data bleeding between user accounts
Automatic data cleanup on user switching



4. Data Persistence & Synchronisation

Cross-Page Persistence

CV scores and feedback persist when navigating between pages
localStorage used for immediate display
Background API updates ensure latest data
Event listeners for real-time updates


Improved Delete Functionality

When deleting current file, automatically displays next most recent
Proper cleanup of scores and errors on deletion
Integration with DynamoDB deletion (Lambda function enhanced)



5. API & Backend Enhancements

Lambda Function Updates

Added DELETE method support for removing CV analyses
Proper error handling and CORS configuration
Query filtering by fileName and userId


Error Handling

Better handling of API responses
Graceful fallback when API returns HTML instead of JSON
Proper content-type checking



UI/UX Improvements
1. Visual Consistency

Matching card styles between Homepage and CV Assistance
Consistent hover effects and animations
Professional appearance without emojis
UK spelling throughout (analysed, optimisation, etc.)

2. Loading States

Intelligent loading - no spinner if cached data exists
Smooth transitions between states
Background updates without UI flicker

3. Error Messaging

Banner notifications for all upload/analysis states
Clear error messages in file manager
Professional warning messages without emojis

4. Button Text Updates

Homepage: "Upload & Get New Analysis" / "Upload CV & Get Analysis"
Dynamic text based on current state

Bug Fixes
1. Authentication Issues

Fixed verification error appearing on success
Resolved stuck sign-in screen for unconfirmed users
Fixed misleading error messages

2. Data Display Issues

Fixed feedback not displaying after page navigation
Resolved score persistence problems
Fixed data showing for wrong user

3. File Management

Fixed error when deleting files
Proper handling of next file selection
Correct sorting of files by date

4. API Integration

Fixed HTML response parsing errors
Proper error handling for failed API calls
Correct endpoint configuration

Technical Improvements
1. Code Organisation

Cleaner separation of concerns
Better error handling throughout
Reduced code complexity in delete operations

2. Performance

Reduced unnecessary API calls
Better caching strategy
Optimised re-renders

3. Reliability

Fallback mechanisms for API failures
Robust error recovery
Consistent state management

Known Limitations

DynamoDB deletion requires Lambda function update
API endpoints must return JSON, not HTML
Verification codes expire per AWS Cognito defaults (24 hours)

This changelog represents a significant upgrade to the Campus2Career platform, focussing on real-time data integration, user experience improvements, and robust error handling throughout the application.


06/07/2025

Initial Problem

S3 was using Cognito Identity ID (eu-west-2:a051ceb3-9c74-c1d8-3fab-386251e0dd66)
DynamoDB was using Cognito User Pool ID (b682e254-00d1-704f-849e-6ffc0da533e2)
This mismatch made it difficult to manage user data consistently

What We Changed
1. Updated CV Analysis Lambda

Modified to accept identityId from the React app
Changed DynamoDB storage to use Identity ID instead of User Pool ID
Now both S3 and DynamoDB use the same identifier

2. Updated React App

Added identityId to the POST request when analyzing CVs
Passed it from handleUploadAndAnalyse → analyseCVWithChatGPT
Ensured consistency across all operations

3. Created New Delete Lambda

Built a dedicated Lambda for deletion operations
Handles both S3 and DynamoDB deletion in one place
Uses POST method (avoiding CORS issues with DELETE)
Accepts fileName, identityId, and bucketName

4. Updated Delete Functionality

Replaced complex deletion logic with single API call
Removed direct S3/DynamoDB operations from React
Maintained all existing UI behavior
Added proper error handling


06/07/2025

What We Accomplished in This Chat

Fixed timestamp sorting issue - Lambda was using Limit: 1 which returned random records instead of the most recent

Removed premature DynamoDB limits
Added proper sorting by timestamp on backend
Now always returns the actual latest CV analysis


Resolved "wrong file displayed" problem - System was showing analysis for older files instead of most recent uploads

Updated get_cv_results Lambda to scan all records first, then sort
Fixed both CV Assistance page and Homepage to display correct latest analysis


Implemented accurate file counting on Homepage

Added fetchFileCount() function to get actual S3 file count
Replaced boolean check with real count from list() API
Added real-time updates when files are added/deleted


Enhanced cross-page synchronization

File count updates automatically when navigating between pages
Homepage reflects changes made on CV Assistance page
Used cvFeedbackUpdated events for real-time updates


Improved data consistency

Homepage now always fetches latest data from API on load
Eliminated stale localStorage data issues
Added proper error handling for S3 operations


Scalable solution - File count will grow indefinitely (0, 1, 2, 3, 10, 100+) without artificial limits

Result: Homepage now accurately shows real CV upload count and latest analysis, updating in real-time as users add/delete files! 🎉