Feature: Backend: Milestone define, update, complete and query API

  Scenario: POST /milestones with name and targetDate returns 201 with status Open
    Given an authenticated Team Member for milestone operations
    When POST /milestones is invoked with planId, name "Sprint Goal" and targetDate "2026-06-30"
    Then the milestones endpoint returns 201 with status "Open"

  Scenario: POST /milestones without targetDate returns 400
    Given an authenticated Team Member for milestone operations
    When POST /milestones is invoked without a targetDate
    Then the milestones endpoint returns 400

  Scenario: PATCH /milestones/:milestoneId returns 200 with updated name
    Given an existing milestone named "Old Name"
    When PATCH /milestones/:milestoneId is invoked with name "New Name"
    Then the milestones endpoint returns 200 with name "New Name"

  Scenario: GET /milestones/:milestoneId returns milestone with progress
    Given a milestone has been created
    When GET /milestones/:milestoneId is invoked
    Then the milestones endpoint returns 200 with a progress field

  Scenario: POST /milestones/:milestoneId/completion returns 409 when linked tasks are not all Done
    Given a milestone exists with linked tasks that are not Done
    When POST /milestones/:milestoneId/completion is invoked for that milestone
    Then the milestones endpoint returns 409
