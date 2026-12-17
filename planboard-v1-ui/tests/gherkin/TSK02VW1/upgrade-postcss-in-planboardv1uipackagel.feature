Feature: Upgrade postcss in planboard-v1-ui/package-lock.json from 8.4.31 to 8.5.12

  Scenario: vulnerable postcss 8.4.31 is not present in the lock file
    Given the planboard-v1-ui package-lock.json file
    When the file is scanned for postcss 8.4.31
    Then postcss 8.4.31 is not found in the lock file

  Scenario: all postcss instances are at version 8.5.12 or higher
    Given the planboard-v1-ui package-lock.json file
    When the installed postcss versions are inspected
    Then every postcss version satisfies 8.5.12 or higher

  Scenario: Next.js build output exists after the upgrade
    Given postcss is upgraded in planboard-v1-ui
    When the Next.js build output directory is checked
    Then a valid Next.js build output exists
