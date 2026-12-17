Feature: Backend: Progress dashboard and overdue items query API

  Scenario: Progress dashboard returns plan task and milestone progress
    Given a Team Member authenticated in a workspace with plans containing tasks and milestones
    When GET /progress-dashboard is invoked without a planId
    Then the response is 200 with a plans array containing task and milestone counts

  Scenario: Progress dashboard returns 404 for unknown planId
    Given a Team Member authenticated in a workspace
    When GET /progress-dashboard is invoked with a planId that does not exist
    Then the response is 404 Plan not found

  Scenario: Overdue items returns incomplete items past due or target date excluding Done
    Given a Team Member authenticated in a workspace with overdue tasks and milestones
    When GET /overdue-items is invoked without filters
    Then the response is 200 with only incomplete items past their due or target date

  Scenario: Overdue items supports server-side pagination
    Given a Team Member authenticated in a workspace with multiple overdue items
    When GET /overdue-items is invoked with pageSize 1 and pageNumber 1
    Then the response is 200 with one item and total reflecting all overdue items
