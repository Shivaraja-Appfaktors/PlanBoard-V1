Feature: Frontend: Plan Sharing and Discussion Thread screens

  Background:
    Given the Next.js UI app is accessible on port 6428

  Scenario: Plan Sharing screen renders at /plan-sharing
    When I request the page at "/plan-sharing"
    Then the page response is 200 and contains "Plan Sharing"

  Scenario: Discussion Thread screen renders at /discussion-thread
    When I request the page at "/discussion-thread"
    Then the page response is 200 and contains "Discussion Thread"

  Scenario: Empty body validation exists in Discussion Thread source
    When I read the source file "app/discussion-thread/page.tsx"
    Then the source contains empty body validation

  Scenario: 409 conflict error handling exists in Plan Sharing source
    When I read the source file "app/plan-sharing/page.tsx"
    Then the source contains 409 conflict handling

  Scenario: 403 forbidden error handling exists in Discussion Thread source
    When I read the source file "app/discussion-thread/page.tsx"
    Then the source contains 403 forbidden handling
