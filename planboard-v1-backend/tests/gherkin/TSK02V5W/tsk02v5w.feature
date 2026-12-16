Feature: Backend: Plan create, update and archive API with Plan aggregate

  Scenario: POST /plans with valid name and ownerId returns 201 with status Active
    Given an authenticated Team Member for plan operations
    When POST /plans is invoked with name "My Business Plan" and ownerId "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11"
    Then the plans endpoint returns 201 and the plan has status "Active"

  Scenario: POST /plans without name returns 400
    Given an authenticated Team Member for plan operations
    When POST /plans is invoked with a missing name field
    Then the plans endpoint returns 400

  Scenario: PATCH /plans/:id on an active plan returns 200 with updated fields
    Given an existing active plan named "Original Plan"
    When PATCH /plans/:id is invoked with updated name "Updated Plan"
    Then the plans endpoint returns 200 with name "Updated Plan"

  Scenario: PATCH /plans/:id on an archived plan returns 409
    Given an existing plan that is already archived
    When PATCH /plans/:id is invoked with updated name "Cannot Update"
    Then the plans endpoint returns 409

  Scenario: POST /plans/:id/archive returns 200 first time and 409 the second time
    Given an existing active plan named "To Be Archived"
    When POST /plans/:id/archive is invoked the first time
    Then the plans endpoint returns 200
    And POST /plans/:id/archive invoked a second time returns 409
