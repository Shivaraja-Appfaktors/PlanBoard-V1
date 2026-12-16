Feature: Backend: Task commands, queries and Task aggregate API

  Scenario: Create task returns 201 with plan and title
    Given a valid workspace with an existing plan and authentication token
    When POST /tasks is invoked with planId and title
    Then the tasks endpoint returns 201 and the task has status "To Do"

  Scenario: Link task to milestone from different plan returns 409
    Given a task belonging to the workspace plan
    When PUT /tasks/:taskId/milestone is invoked with the cross-plan milestone
    Then the tasks endpoint returns 409

  Scenario: Overdue filter returns only past-due non-Done tasks
    Given two tasks with past due dates where one is In Progress and one is Done
    When GET /tasks is invoked with overdueOnly=true
    Then only the In Progress task is returned and the Done task is excluded

  Scenario: Assign task to non-member returns 400
    Given a task in the workspace
    When PUT /tasks/:taskId/assignee is invoked with a non-member userId
    Then the tasks endpoint returns 400
