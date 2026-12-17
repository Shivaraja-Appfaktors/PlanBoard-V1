Feature: Frontend: Plan List and Plan Detail screens

  Background:
    Given the plan screens app is running on port 6428

  Scenario: Plan List renders on direct navigation
    When I navigate to the plan list screen at "/plan-list"
    Then the plan list page returns 200 and contains the plan list shell

  Scenario: Plan List contains status filter controls
    When I navigate to the plan list screen at "/plan-list"
    Then the plan list page contains status filter options

  Scenario: Plan Detail renders on direct navigation
    When I navigate to the plan detail screen at "/plan-detail"
    Then the plan detail page returns 200 and contains the plan detail shell

  Scenario: Plan Detail not-found state is reachable
    When I navigate to the plan detail screen at "/plan-detail?id=nonexistent-id"
    Then the plan detail page returns 200 and contains a valid HTML document
