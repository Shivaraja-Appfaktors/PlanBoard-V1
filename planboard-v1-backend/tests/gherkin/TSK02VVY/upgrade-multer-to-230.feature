Feature: Upgrade multer in planboard-v1-backend/pnpm-lock.yaml to 2.3.0

  Scenario: Backend starts cleanly after multer upgrade
    Given the backend service is running with multer 2.3.0 installed
    When a GET request is sent to the /health endpoint
    Then the response status is 200 and the service reports healthy

  Scenario: Backend API endpoints remain accessible after multer upgrade
    Given the backend service is running with multer 2.3.0 installed
    When a GET request is sent to the /plans endpoint without authentication
    Then the response status is 401 indicating the endpoint is reachable but requires authentication
