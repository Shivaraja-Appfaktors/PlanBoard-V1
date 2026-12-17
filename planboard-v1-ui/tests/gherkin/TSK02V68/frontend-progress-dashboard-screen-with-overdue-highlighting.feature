Feature: Frontend: Progress Dashboard screen with overdue highlighting

  Background:
    Given the progress dashboard UI is running on port 6428

  Scenario: Progress Dashboard renders at /progress-dashboard without 404
    When a GET request is made to the progress dashboard at "/progress-dashboard"
    Then the progress dashboard response is not 404

  Scenario: Progress Dashboard source contains plan progress rendering
    When I inspect the progress dashboard source "app/progress-dashboard/page.tsx"
    Then the progress dashboard source has plan progress rendering

  Scenario: Progress Dashboard source contains overdue item highlighting
    When I inspect the progress dashboard source "app/progress-dashboard/page.tsx"
    Then the progress dashboard source has overdue item highlighting

  Scenario: Progress Dashboard source contains paging for overdue items
    When I inspect the progress dashboard source "app/progress-dashboard/page.tsx"
    Then the progress dashboard source has overdue paging logic

  Scenario: Progress Dashboard source handles plan-not-found 404 state
    When I inspect the progress dashboard source "app/progress-dashboard/page.tsx"
    Then the progress dashboard source has plan-not-found handling

  Scenario: progress-api exports getProgressDashboard and listOverdueItems
    When I inspect the progress dashboard source "src/modules/team-collaboration-and-progress-monitoring/progress-api.ts"
    Then the progress dashboard source exports getProgressDashboard
    And the progress dashboard source exports listOverdueItems
