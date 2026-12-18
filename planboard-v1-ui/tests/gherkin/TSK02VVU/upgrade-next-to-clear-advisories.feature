Feature: Upgrade next in planboard-v1-ui/package-lock.json to clear the listed advisories

  Scenario: Next.js package version is upgraded to 15.5.28 to clear all listed advisories
    Given the planboard-v1-ui package.json exists
    When I read the installed next package version
    Then the next version should be 15.5.28 or higher

  Scenario: Application builds successfully with upgraded Next.js
    Given the planboard-v1-ui project has next 15.5.28 installed
    When the Next.js build is run
    Then the build completes successfully with no type errors
