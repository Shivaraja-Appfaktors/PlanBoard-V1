Feature: Upgrade glob in planboard-v1-backend/pnpm-lock.yaml from 10.4.5 to 10.5.0

  Scenario: Backend starts successfully after glob upgrade
    Given the backend is running with glob upgraded to 10.5.0
    When a GET request is made to the health endpoint after glob upgrade
    Then the glob upgrade health response status is 200

  Scenario: Backend health endpoint reports ok status after glob upgrade
    Given the backend is running with glob upgraded to 10.5.0
    When a GET request is made to the health endpoint after glob upgrade
    Then the glob upgrade health response body contains status ok
