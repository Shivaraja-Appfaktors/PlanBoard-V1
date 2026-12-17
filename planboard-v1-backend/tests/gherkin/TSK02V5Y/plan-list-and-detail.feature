Feature: Plan list and plan detail query API

  Scenario: List plans returns 200 with active plans filtered by status
    Given an authenticated Team Member with plans in their workspace
    When GET /plans is requested with status=Active
    Then the list response status is 200 with only Active plans returned

  Scenario: Get plan by ID returns 200 for an existing plan
    Given an existing plan in the Team Member workspace
    When GET /plans/:id is requested with the existing plan ID
    Then the detail response status is 200 with the plan details

  Scenario: Get plan by ID returns 404 for an unknown plan ID
    Given the backend service is running
    When GET /plans/:id is requested with an unknown plan ID
    Then the detail response status is 404

  Scenario: List plans returns 400 for an invalid status filter value
    Given an authenticated Team Member in the workspace
    When GET /plans is requested with status=InvalidStatus
    Then the list response status is 400

  Scenario: List plans returns 400 when pageSize exceeds the maximum limit
    Given an authenticated Team Member in the workspace
    When GET /plans is requested with pageSize=999
    Then the list response status is 400
