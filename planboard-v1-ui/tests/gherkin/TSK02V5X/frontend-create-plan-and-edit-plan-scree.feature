Feature: Frontend: Create Plan and Edit Plan screens

  Scenario: Create Plan route renders at /create-plan
    Given the plan screens UI app is running on port 6428
    When a plan screens GET request is made to "/create-plan"
    Then the plan screens response is not 404

  Scenario: Edit Plan route renders at /edit-plan
    Given the plan screens UI app is running on port 6428
    When a plan screens GET request is made to "/edit-plan"
    Then the plan screens response is not 404

  Scenario: Create Plan source calls POST /plans
    When the plan screens source file "src/modules/business-plan-organization/api.ts" is loaded
    Then the plan screens api source calls POST /plans

  Scenario: Edit Plan source handles 409 archived plan response
    When the plan screens source file "app/edit-plan/page.tsx" is loaded
    Then the plan screens edit source handles 409 for archived plans

  Scenario: api module exports createPlan, updatePlan and archivePlan
    When the plan screens source file "src/modules/business-plan-organization/api.ts" is loaded
    Then the plan screens api source exports createPlan
    And the plan screens api source exports updatePlan
    And the plan screens api source exports archivePlan
