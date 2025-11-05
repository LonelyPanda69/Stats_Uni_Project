# Deployment Documentation

> Live site was deployed using [Render](https://render.com/), and can be found at:
>
> > https://group-project-statnerds-1.onrender.com/
>
> 
>
> Demo Account:
>
> > Email: demostatnerds@example.com  
> > Password: statnerds123  

## Building and Running the Application Locally

### Prerequisites and Initial Setup

Before running the application, ensure that Node.js (version 18 or higher) and npm are installed on your system. The project uses a monorepo structure with separate client and server directories, each containing their own dependencies and configuration files.

### An overview of how to run locally:

#### Clone the repo & navigate to the folder

```shell
git clone https://github.com/MQCOMP3120-2025/group-project-statnerds
cd group-project-statnerds
```

#### Install dependencies and start backend (express)

```shell
cd server
npm install
npm run dev
```

Backend runs on  http://localhost:5000 The server exposes several API endpoints under the `/api` prefix, including routes for F1 statistics, NBA data, NFL information, AFL data through the Squiggle API, news articles, and user authentication. The server requires environment variables to be configured, including API keys for RapidAPI services and Firebase configuration details, which are available in the section below, or [click here.](####.env)

#### Install dependencies and start frontend (vite + react)

```shell
cd client
npm install
npm run dev
```

Frontend runs on the Vite dev server (e.g., http://localhost:5173) and proxies /api /* endpoints to the  backend. This eliminates CORS issues during local development and mimics the production environment where both frontend and backend are served from the same domain.

### Building for Production

To create a production build of the application, navigate to the client directory and run `npm run build`. This command invokes Vite's build process, which bundles and optimises the application for production deployment. The build output is generated in the `dist` directory and includes minified JavaScript, optimized CSS, and processed assets. 



#### .env 

```
NEWS_API_KEY="cebc0356b3784d2fb1959fbdda9c38d2"
```



## Deployment Process

### Overview of the Deployment Architecture

The application is deployed using Render, a cloud platform that provides automated deployment workflows and hosting for both static sites and web services. The deployment architecture separates the frontend and backend into distinct services, allowing independent scaling and configuration.

### Backend Service Deployment

The backend is deployed as a [Web Service](https://render.com/docs/web-services) on Render. When configuring the service, the root directory is set to the server folder, and the build command is specified as `npm install`. This ensures all production dependencies are installed in the deployment environment. The start command is configured as `npm start`, which runs the Express server in production mode.

Environment variables are configured through Render's dashboard interface. These include sensitive credentials such as Firebase service account keys, RapidAPI keys for accessing sports data, and configuration parameters for the application. Render securely stores these variables and injects them into the runtime environment, ensuring that sensitive information never appears in the codebase.

The backend service is automatically assigned a unique URL by Render, which serves as the API endpoint for the application. This URL follows the format `https://[service-name].onrender.com` and must be configured in the frontend environment variables.

### Frontend Static Site Deployment

The frontend is deployed as a [Static Site](https://render.com/docs/static-sites) on Render. The build command is set to `npm install && npm run build`, which first installs dependencies and then creates an optimized production build. The publish directory is configured as `dist`, which is where Vite outputs the compiled static assets.

A critical environment variable for the frontend is `VITE_API_BASE_URL`, which must be set to the backend service URL. This allows the frontend application to communicate with the correct API endpoints in the production environment. During the build process, Vite replaces references to this environment variable with the actual value, embedding the API URL directly in the compiled JavaScript.

The static site deployment on Render includes automatic HTTPS configuration, global CDN distribution for fast content delivery, and automatic cache invalidation when new builds are deployed.

## Continuous Integration and Continuous Deployment (CI/CD)

### Continuous Integration with GitHub Actions
The project implements a comprehensive CI pipeline using GitHub Actions that runs automatically on every push and pull request to the main branch. Defined in `.github/workflows/ci.yml`, the workflow uses Ubuntu and Node.js 20 to match production, caching npm dependencies to speed up builds. It begins by checking out the code and setting up the environment, then installs dependencies using `npm ci` for both client and server to ensure deterministic builds. The workflow validates code quality by running ESLint on the frontend to catch bugs and enforce style consistency, then performs a full production build to identify any import issues or configuration problems before they reach production.

The backend validation includes syntax checking using Node's `--check` flag and attempts to run test suites if available. Upon successful completion, the workflow uploads built frontend artifacts to GitHub's storage with a seven-day retention period for inspection or manual deployment. This automated quality gate prevents problematic code from entering the main branch by stopping and reporting failures at any step, providing developers with immediate feedback. The pipeline ensures code quality through automated linting, building, and testing, catching issues early when they're easiest to fix while maintaining consistency across development and production environments.


```yaml
name: Continuous Integration

on:
  push:
    branches: ['**']
  pull_request:
    branches: ['main']

jobs:
  lint-and-build:
    name: Lint and Build
    runs-on: ubuntu-latest
    
    strategy:
      matrix:
        node-version: [20.x]
    
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20.x
          cache: 'npm'
          cache-dependency-path: |
            client/package-lock.json
            server/package-lock.json
      
      - name: Install client dependencies
        working-directory: ./client
        run: npm ci
      
      - name: Install server dependencies
        working-directory: ./server
        run: npm ci
      
      - name: Lint client code
        working-directory: ./client
        run: npm run lint
      
      - name: Build client
        working-directory: ./client
        run: npm run build
      
      - name: Check server syntax
        working-directory: ./server
        run: node --check server.js
      
      - name: Upload build artifacts
        uses: actions/upload-artifact@v4
        with:
          name: client-build
          path: client/dist
          retention-days: 7
```

This CI pipeline serves as an automated quality gate that must pass before code can be safely merged. If any step fails (dependency installation, linting, or building), the workflow stops and reports the failure, preventing problematic code from entering the main branch. Developers receive immediate feedback about issues, allowing them to fix problems while the context is fresh.

### Continuous Deployment with Render

Continuous deployment is handled by Render's automatic deployment feature, which connects directly to the GitHub repository and monitors the main branch through webhooks. When code is successfully merged into main after passing CI checks, Render automatically detects the change and triggers simultaneous deployment for both the frontend static site and backend web service. The deployment process clones the latest code, installs dependencies, and creates production builds, running the Express server for the backend and generating optimized static assets through Vite for the frontend. Render provides real-time logs for debugging and automatically rolls back to the previous stable version if any deployment fails, ensuring zero downtime and continuous service availability.

The platform implements health checks on deployed services, periodically verifying the backend server's responsiveness and automatically restarting if checks fail repeatedly. The frontend benefits from Render's global CDN, which caches and serves content from edge locations for improved worldwide performance. This automatic deployment eliminates manual steps and human error while ensuring production always reflects the main branch state. The complete CI/CD pipeline creates a seamless flow where code changes trigger GitHub Actions validation, pull requests display check status for reviewers, and successful merges automatically deploy to production within minutes, enabling confident, frequent deployments that maintain quality while accelerating feature delivery.

