Feature: Upgrade tinypool in planboard-v1-ui/package-lock.json to a fixed version

  Scenario: tinypool 0.8.4 is not present in the lock file
    Given the planboard-v1-ui lock file is loaded for tinypool verification
    When the file is scanned for tinypool 0.8.4
    Then tinypool 0.8.4 is not found in the lock file

  Scenario: tinypool version satisfies 2.1.2 or higher
    Given the planboard-v1-ui lock file is loaded for tinypool verification
    When the installed tinypool versions are inspected
    Then every tinypool version satisfies 2.1.2 or higher

  Scenario: Next.js build output is valid after the tinypool upgrade
    Given tinypool is upgraded in planboard-v1-ui
    When the Next.js build output directory is checked after tinypool upgrade
    Then a valid Next.js build output exists after tinypool upgrade
