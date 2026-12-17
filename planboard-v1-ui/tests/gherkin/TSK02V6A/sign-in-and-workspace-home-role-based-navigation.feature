Feature: Frontend: Sign In and Workspace Home role-based navigation screens

  Scenario: Sign In page renders at /sign-in with an email and password form
    Given the planboard UI server is running on port 6428
    When a GET request is sent to "/sign-in"
    Then the response is HTTP 200 with a sign-in form

  Scenario: Workspace Home route exists and does not return 404
    Given the planboard UI server is running on port 6428
    When a GET request is sent to "/workspace-home"
    Then the response is not HTTP 404

  Scenario: Sign In source code distinguishes 401 and 403 errors
    When the source file "app/sign-in/page.tsx" is read
    Then the sign-in source handles 403 as account deactivated
    And the sign-in source handles 401 as invalid credentials

  Scenario: auth-api module exports signIn, signOut and getCurrentUser
    When the source file "src/modules/workspace-access-and-shell/auth-api.ts" is read
    Then the source exports signIn
    And the source exports signOut
    And the source exports getCurrentUser

  Scenario: NavDrawer filters navigation items by role
    When the source file "src/components/NavDrawer.tsx" is read
    Then the NavDrawer source contains role-based filtering
