Feature: Upgrade body-parser in planboard-v1-backend/pnpm-lock.yaml from 1.20.4 to 1.20.9

  Scenario: Backend builds successfully after body-parser upgrade
    Given the planboard-v1-backend has body-parser upgraded to 1.20.9 in pnpm-lock.yaml
    When the backend build is executed
    Then the build completes without errors

  Scenario: JSON request body parsing works correctly after upgrade
    Given the planboard-v1-backend service is running with body-parser 1.20.9
    When a POST request with a JSON body is sent to an API endpoint
    Then the request body is parsed correctly and the endpoint responds successfully
