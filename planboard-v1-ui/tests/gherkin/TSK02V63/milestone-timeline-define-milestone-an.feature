Feature: Frontend: Milestone Timeline, Define Milestone and Milestone Detail screens

  Background:
    Given the milestone screens app is running on port 6428

  Scenario: Milestone Timeline renders at /milestone-timeline
    When a milestone screens GET request is made to "/milestone-timeline"
    Then the milestone screens response status is not 404

  Scenario: Define Milestone renders at /define-milestone
    When a milestone screens GET request is made to "/define-milestone"
    Then the milestone screens response status is not 404

  Scenario: Milestone Detail renders at /milestone-detail
    When a milestone screens GET request is made to "/milestone-detail"
    Then the milestone screens response status is not 404
