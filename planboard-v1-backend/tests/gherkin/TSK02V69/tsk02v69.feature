Feature: Backend: Sign-in, sign-out and current user context with User aggregate

  Scenario: POST /sign-in with valid credentials returns 200 and a session token
    Given an active user with email alice@example.com and password test-password
    When POST /sign-in is invoked with those credentials
    Then the auth endpoint returns 200 with a token and userId

  Scenario: POST /sign-in with wrong password returns 401
    Given an active user with email alice@example.com
    When POST /sign-in is invoked with an incorrect password
    Then the auth endpoint returns 401

  Scenario: POST /sign-in for a deactivated user returns 403
    Given a deactivated user with email inactive@example.com and password inactive-password
    When POST /sign-in is invoked with those credentials
    Then the auth endpoint returns 403

  Scenario: POST /sign-in with missing email returns 400
    Given a sign-in request with no email field
    When POST /sign-in is invoked with that payload
    Then the auth endpoint returns 400

  Scenario: POST /sign-out revokes the session and GET /me returns 401
    Given a signed-in user with a valid session token
    When POST /sign-out is invoked with that token
    Then the auth endpoint returns 204
    And GET /me with the revoked token returns 401
