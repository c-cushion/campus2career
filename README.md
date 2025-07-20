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