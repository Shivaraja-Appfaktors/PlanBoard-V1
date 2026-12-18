Feature: Upgrade vitest in planboard-v1-ui/package-lock.json from 1.6.1 to 3.2.6

  Scenario: Vitest 3.2.6+ is installed in package-lock.json
    Given the vitest entry in planboard-v1-ui package-lock.json is read
    When the installed vitest version is checked
    Then vitest version 3.2.6 or higher is listed in node_modules

  Scenario: Existing test suite passes with upgraded vitest
    Given the planboard-v1-ui dependencies are installed
    When the vitest test suite is run
    Then all tests pass without errors
