Feature: Backend: Plan sharing, responsibility and comments API

  Scenario: POST /plan-shares creates a share and returns 201
    Given an authenticated Team Member with a valid planId and teamMemberId
    When POST /plan-shares is invoked with the planId and teamMemberId
    Then the collaboration endpoint returns 201 with a planShareId

  Scenario: POST /plan-shares returns 409 on duplicate share
    Given a plan share already exists for a given planId and teamMemberId
    When POST /plan-shares is invoked with the same planId and teamMemberId
    Then the collaboration endpoint returns 409

  Scenario: POST /comments returns 201 when member holds a plan share
    Given an authenticated Team Member with an active plan share for the target plan
    When POST /comments is invoked with a non-empty body targeting that plan
    Then the collaboration endpoint returns 201 with a commentId

  Scenario: POST /comments returns 403 when member has no plan share
    Given an authenticated Team Member without a plan share for the target plan
    When POST /comments is invoked with a valid payload
    Then the collaboration endpoint returns 403

  Scenario: DELETE /plan-shares returns 204
    Given an existing plan share with a known id
    When DELETE /plan-shares is invoked with that share id
    Then the collaboration endpoint returns 204
