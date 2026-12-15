Feature: Backend: Milestone completion and task-plan invariants with schema migration

  Scenario: completeMilestone saves status Completed and completedAt when all tasks are Done
    Given a milestone with two linked tasks both in status Done
    When MilestoneCompletionService completeMilestone runs for the milestone
    Then the Milestone is saved with status Completed and a non-null completedAt

  Scenario: completeMilestone is rejected when any linked task is not Done
    Given a milestone with one linked task in status In Progress
    When completeMilestone runs for the milestone
    Then the completion is rejected and no change is written to the milestone

  Scenario: Linking a task to a milestone from a different plan is rejected
    Given a task belonging to plan-A and a milestone belonging to plan-B
    When the task is linked to the milestone of plan-B
    Then the linkToMilestone call is rejected with a cross-plan error

  Scenario: Attempting to change planId on a task is rejected
    Given an existing task with planId plan-1
    When a reassignPlan call is made with plan-2
    Then the call is rejected and the stored planId remains plan-1
