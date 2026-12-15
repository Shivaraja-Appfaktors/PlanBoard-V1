Feature: Backend: Scaffolding planboard-v1-backend modular monolith shell

  Scenario: Health endpoint returns 200 when database is mocked
    Given the backend service is running with MOCK_INFRA enabled
    When a GET request is made to /health
    Then the response status is 200
    And the response body contains status ok

  Scenario: Auth guard returns 401 for protected route without token
    Given the backend service is running with MOCK_INFRA enabled
    When a GET request is made to /probe without an Authorization header
    Then the response status is 401

  Scenario: Auth guard returns 200 for protected route with valid JWT
    Given the backend service is running with MOCK_INFRA enabled
    When a GET request is made to /probe with a valid Bearer JWT
    Then the response status is 200

  Scenario: CORS echoes allowed origin with credentials
    Given the backend service is running with MOCK_INFRA enabled
    When a GET request to /health includes Origin header "http://localhost:6428"
    Then the response includes Access-Control-Allow-Origin "http://localhost:6428"
    And the response includes Access-Control-Allow-Credentials "true"

  Scenario: CORS rejects unlisted origin
    Given the backend service is running with MOCK_INFRA enabled
    When a GET request to /health includes Origin header "http://evil.test"
    Then the response does not include an Access-Control-Allow-Origin header
