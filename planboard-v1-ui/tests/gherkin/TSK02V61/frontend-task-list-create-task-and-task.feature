Feature: Frontend: Task List, Create Task and Task Detail screens

  Scenario: Task List screen renders without 404
    Given the task screens UI app is running on port 6428
    When a task screens GET request is made to "/task-list"
    Then the task screens response is not 404

  Scenario: Create Task screen renders without 404
    Given the task screens UI app is running on port 6428
    When a task screens GET request is made to "/create-task"
    Then the task screens response is not 404

  Scenario: Task Detail screen renders without 404
    Given the task screens UI app is running on port 6428
    When a task screens GET request is made to "/task-detail"
    Then the task screens response is not 404

  Scenario: Tasks API source calls POST /tasks
    When the tasks api source file is loaded
    Then the tasks api source calls POST "/tasks"

  Scenario: Tasks API source calls PUT /tasks/:taskId/status
    When the tasks api source file is loaded
    Then the tasks api source calls PUT "/tasks/:taskId/status"
