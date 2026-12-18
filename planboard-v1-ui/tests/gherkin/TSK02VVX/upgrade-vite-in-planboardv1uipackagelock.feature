Feature: Upgrade vite in planboard-v1-ui/package-lock.json from 5.4.21 to 6.4.6

  Scenario: Vite 6.4.6 is installed in package-lock.json
    Given the planboard-v1-ui package-lock.json is read
    When the installed vite version is checked
    Then vite version 6.4.6 is listed in node_modules

  Scenario: Application build succeeds with vite 6.4.6
    Given dependencies are installed with vite 6.4.6
    When the production build is run
    Then the build completes without errors
