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

30/3/2025

Key Changes Implemented in Our AWS Infrastructure

Created a modular structure for Lambda/API Gateway deployment:

Developed an api-lambda module to package Lambda function and API Gateway together
Used naming variables to avoid resource naming conflicts


Implemented user authentication:

Secured API Gateway with Cognito User Pool authorizer
Configured Lambda to verify and extract user claims
Added authorization checks that prevent unauthenticated API access


Implemented unique resource naming:

Added random suffix to resource names to prevent naming collisions
Separated internal resource names from API endpoint paths


Addressed AWS resource dependencies:

Fixed deprecated stage_name in API Gateway deployment
Added proper AWS API Gateway stage resource


Created secrets management solution:

Developed a separate module for AWS Secrets Manager
Implemented secure secret creation without storing values in code
Configured IAM policies for Lambda to access secrets


Solved Lambda code update issues:

Implemented Lambda versioning with publish = true
Used description with timestamp to force updates


Enhanced VPC connectivity for Lambda:

Added VPC endpoint for Secrets Manager
Configured security groups for proper service access


Implemented proper Lambda code bundling:

Created proper Node.js project structure with dependencies
Bundled AWS SDK v3 with Lambda code
Configured Lambda to access Secrets Manager from within VPC


Added security features:

Implemented separate security groups for Lambda functions
Used IAM role with least privilege principles
Configured CORS headers for API Gateway
Ensured APIs require valid authentication tokens


Improved deployment workflow:

Organized resource outputs for cross-module references
Created clean directory structure for Lambda code


01/4/2025

Added text-to-French translation functionality to existing AWS Lambda function
Updated Lambda code to call OpenAI API for translation with error handling
Modified API Gateway configuration to support POST requests with Cognito authentication
Updated Terraform code to include new API Gateway POST method and proper CORS settings
Increased Lambda timeout to handle OpenAI API calls
Fixed deployment issues to ensure new API endpoints are properly published
Created a React UI component with text input for translation requests
Implemented detailed error handling and debugging for the Lambda and React application
Added Lambda permissions for Secrets Manager to securely access OpenAI API keys


05/04/2025

Added lambda to cognito that will create a folder in a specific s3 bucket linked to the user when creating account
the bucket is locked down to that user using a specifly permissions policy
the data in the folder is encrypted via aws KMS

challenge faced is that the terraform had a script run to attached a lambda to cognito that would create a folder in s3 for the new user
this script it was found after a few hours was overwriting other cognito configuration that then woudl not allow new users to be created
after debugging by looking in the logs and running commands manually


13/04/2025

Added a new LandingPage to your Campus2Career web app that matches the design from your reference image
Created a separate Footer component to appear consistently across all pages
Modified the NavigationBar component to center the Campus2Career text
Updated the App.js file to include the Footer component and handle authentication state
Made the "Get Started" button trigger the sign-up authentication flow
Made the Campus2Career text in the login screen clickable to cancel the authentication process
Fixed issues with the Amplify Authenticator to hide the tab navigation between Sign In and Create Account modes
Added CSS to target and hide the specific tab list element while keeping the form fields visible
Added a light blue background bar behind the authentication screen title for better visual design
Ensured consistent styling between the login/signup screens and the main application
Implemented conditional rendering based on authentication state throughout the app
Added proper user flow navigation between screens with cancel buttons and navigation handlers

27/04/2025

Components Developed
1. Dashboard/HomepageLoggedIn
Created a personalized homepage for authenticated users. Displays user's name, CV score, activity metrics (applications, CV uploads, saved jobs). Shows recommended internships with match percentages. Provides CV improvement tips. Features a responsive layout with mobile and desktop views.

2. CvAssistance
Built a CV analysis tool that allows users to upload their CV for AI-powered feedback. Includes drag & drop file upload functionality. Displays AI feedback including structure, content, and keyword recommendations. Shows CV score with visual progress indicator. Lists recently uploaded documents with status.

Routing Setup
Configured React Router with appropriate routes. The root path shows landing page for visitors and dashboard for logged-in users. The CV assistance path provides access to the CV analysis tool. Account details path leads to user profile management. Added several other protected routes for authenticated users.

User Authentication Flow
Set up conditional rendering to show appropriate UI based on login state. Added functionality to access and display user's given_name from Cognito. Integrated sign-out capability throughout the application.