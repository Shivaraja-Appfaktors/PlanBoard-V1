Feature: Frontend: Scaffolding planboard-v1-ui app shell

  Background:
    Given the Next.js server is running on port 6428

  Scenario: sign-in page returns 200 HTML on direct GET
    When a GET request is made to "/sign-in"
    Then the response status is 200 and the body contains a sign-in form

  Scenario: workspace home returns 200 HTML with navigation links
    When a GET request is made to "/"
    Then the response status is 200 and the body contains navigation links for Plan Task Milestone and Progress

  Scenario: auth context has no browser storage writes
    When the auth context source file is read
    Then it contains no calls to localStorage.setItem or sessionStorage.setItem
