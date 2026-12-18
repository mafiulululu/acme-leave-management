# QA Checkpoints — Project 1: Leave Management (Acme Textiles)

**BMAD agent: PO (Sofia)**
**Stage:** Inception — User Stories, Part 2 (Gate F)
**Date:** 2026-12-14
**Status:** Generated from the approved Gate E Story Generation Plan — awaiting the user's approval at Gate F

---

## 1. Purpose And The Rule This File Follows

The mentor's rules fix what a checkpoint is:

> *"Every acceptance criterion and edge case has at least one test, named after it."* — mentor Test rule 1
> *"The QA checkpoints become the regression suite: one command runs every test, before each push. Every bug fixed gets a test that would have caught it."* — mentor Test rule 6

So this file carries **one checkpoint per acceptance criterion** — **261** of them — and **every checkpoint names the test that closes it**. A criterion with no checkpoint is a defect, and a checkpoint with no criterion is an orphan.

**Sources.** `aidlc-docs/inception/user-stories/stories.md` (the 58 stories and their 261 criteria) · `aidlc-docs/inception/requirements/srs.md` §5 (SR-01…SR-20) and §4.1 (INV-1…INV-10 + INV-5a) · `brd.md` §9 (A-1…A-12) and §4 (I-1…I-4) · `prd.md` §5.2 (the four incidents are the success measures) · `requirements.md` §6.1 (NFR-15…NFR-18).

**The naming rule.** A checkpoint's test name is **the rule it proves** — so the checker can find the test from the rule id, and the rule from the test. Format: `qa_<story>_<slug>`.

---

## 2. The Checkpoint Register

### 2.1 E-01 — Leave Types And Balances

| Checkpoint | Story · criterion | Test name | Proves | Endpoint |
|------------|-------------------|-----------|--------|----------|
| QA-001 | E-01-S1 AC-1 | `qa_e01_s1_exactly_three_leave_types` | SR-11 · BR-11 · FR-09 | `GET /api/leave-types` |
| QA-002 | E-01-S1 AC-2 | `qa_e01_s1_leave_types_return_200` | SR-11 · NFR-07 | `GET /api/leave-types` |
| QA-003 | E-01-S1 AC-3 | `qa_e01_s1_leave_types_unauthenticated_401` | SR-15 · NFR-07 | `GET /api/leave-types` |
| QA-004 | E-01-S1 AC-4 | `qa_e01_s1_no_leave_type_mutation_route` | SR-11 · BR-11 · D-P1-06 | *(no route)* |
| QA-005 | E-01-S2 AC-1 | `qa_e01_s2_balance_per_type_per_year` | SR-02 · FR-03 · INV-2 | `GET /api/balances` |
| QA-006 | E-01-S2 AC-2 | `qa_e01_s2_remaining_is_opening_minus_used` | SR-02 · INV-2 | `GET /api/balances` |
| QA-007 | E-01-S2 AC-3 | `qa_e01_s2_balances_return_200` | SR-02 · NFR-07 | `GET /api/balances` |
| QA-008 | E-01-S2 AC-4 | `qa_e01_s2_balances_unauthenticated_401` | SR-02 · NFR-07 | `GET /api/balances` |
| QA-009 | E-01-S2 AC-5 | `qa_e01_s2_no_balance_for_unheld_combination` | INV-2 · SR-02 | `GET /api/balances` |
| QA-010 | E-01-S3 AC-1 | `qa_e01_s3_submission_does_not_move_balance` | SR-03 · INV-8 | `POST /api/leave-requests` |
| QA-011 | E-01-S3 AC-2 | `qa_e01_s3_rejection_does_not_move_balance` | SR-03 · INV-8 | `POST .../reject` |
| QA-012 | E-01-S3 AC-3 | `qa_e01_s3_cancellation_does_not_move_balance` | SR-03 · INV-8 | `POST .../cancel` |
| QA-013 | E-01-S3 AC-4 | `qa_e01_s3_approval_moves_balance_by_working_days` | SR-03 · INV-8 · A-4 | `POST .../approve` |
| QA-014 | E-01-S4 AC-1 | `qa_e01_s4_over_balance_refused_at_submission_409` | SR-04 · INV-3 · BR-4 · **D-P1-40** | `POST /api/leave-requests` |
| QA-015 | E-01-S4 AC-2 | `qa_e01_s4_over_balance_reserves_nothing` | SR-03 · SR-04 · INV-8 | `POST /api/leave-requests` |
| QA-016 | E-01-S4 AC-3 | `qa_e01_s4_over_balance_refusal_names_reason` | SR-04 · NFR-07 | `POST /api/leave-requests` |
| QA-017 | E-01-S4 AC-4 | `qa_e01_s4_over_balance_refused_at_approval_409` | SR-04 · INV-3 · A-4 | `POST .../approve` |
| QA-018 | E-01-S4 AC-5 | `qa_e01_s4_balance_unchanged_after_refused_approval` | SR-03 · INV-3 · INV-8 | `POST .../approve` |
| QA-019 | E-01-S5 AC-1 | `qa_e01_s5_leave_year_is_calendar_year` | SR-02 · FR-10 · D-P1-10 | *(seed)* |
| QA-020 | E-01-S5 AC-2 | `qa_e01_s5_request_draws_on_its_own_year_balance` | SR-02 · FR-10 | `POST /api/leave-requests` |
| QA-021 | E-01-S6 AC-1 | `qa_e01_s6_year_crossing_split_2_and_3_2028` | SR-01, INV-1 · FR-10 · SRS §6.2 | `POST /api/leave-requests` |
| QA-022 | E-01-S6 AC-2 | `qa_e01_s6_single_year_request_has_one_split_row` | REL-6 · INV-1 | `GET /api/leave-requests/:id` |
| QA-023 | E-01-S6 AC-3 | `qa_e01_s6_split_sums_to_request_working_days` | INV-1 · SR-05 | `GET /api/leave-requests/:id` |
| QA-024 | E-01-S6 AC-4 | `qa_e01_s6_each_portion_names_its_own_balance` | REL-6, REL-7, INV-2 | `GET /api/leave-requests/:id` |
| QA-025 | E-01-S6 AC-5 | `qa_e01_s6_single_year_approval_touches_one_year` | SR-05 · SR-03 · INV-8 | `POST .../approve` |
| QA-026 | E-01-S7 AC-1 | `qa_e01_s7_new_year_starts_at_opening_value` | SR-06 · BR-6 · D-P1-07 | *(seed)* |
| QA-027 | E-01-S7 AC-2 | `qa_e01_s7_prior_year_balance_unchanged` | SR-06 · FR-10 | *(seed)* |
| QA-028 | E-01-S7 AC-3 | `qa_e01_s7_previous_year_request_still_retrievable` | SR-12 · FR-11 | `GET /api/leave-requests` |
| QA-029 | E-01-S7 AC-4 | `qa_e01_s7_opening_balance_labelled_illustrative` | SR-06 · FR-03 · D-P1-07 | `GET /api/balances` |

### 2.2 E-02 — Applying For Leave

| Checkpoint | Story · criterion | Test name | Proves | Endpoint |
|------------|-------------------|-----------|--------|----------|
| QA-030 | E-02-S1 AC-1 | `qa_e02_s1_weekend_excluded_from_preview` | SR-01 · FR-01 · UX-01 · **I-1** | `POST /api/leave-requests/preview` |
| QA-031 | E-02-S1 AC-2 | `qa_e02_s1_preview_shows_balance_left` | UX-01 · FR-03 · A-1 | `POST /api/leave-requests/preview` |
| QA-032 | E-02-S1 AC-3 | `qa_e02_s1_preview_creates_no_request` | UX-01 · SR-03 | `POST /api/leave-requests/preview` |
| QA-033 | E-02-S1 AC-4 | `qa_e02_s1_preview_appears_once_both_dates_picked` | UX-01 · FR-01 | `POST /api/leave-requests/preview` |
| QA-034 | E-02-S1 AC-5 | `qa_e02_s1_preview_and_submit_agree` | SR-01 · INV-1 | `POST /api/leave-requests/preview` |
| QA-035 | E-02-S1 AC-6 | `qa_e02_s1_preview_unauthenticated_401` | NFR-07 · SR-15 | `POST /api/leave-requests/preview` |
| QA-036 | E-02-S1 AC-7 | `qa_e02_s1_preview_missing_end_date_422` | NFR-07 · UX-02 | `POST /api/leave-requests/preview` |
| QA-037 | E-02-S2 AC-1 | `qa_e02_s2_submission_creates_pending_request` | FR-01 · SR-01 · INV-1 | `POST /api/leave-requests` |
| QA-038 | E-02-S2 AC-2 | `qa_e02_s2_request_carries_type_dates_reason` | FR-01 · REL-3 | `GET /api/leave-requests/:id` |
| QA-039 | E-02-S2 AC-3 | `qa_e02_s2_working_days_exclude_friday_saturday` | SR-01 · NFR-11 | `POST /api/leave-requests` |
| QA-040 | E-02-S2 AC-4 | `qa_e02_s2_valid_submission_returns_201` | FR-01 · NFR-07 | `POST /api/leave-requests` |
| QA-041 | E-02-S2 AC-5 | `qa_e02_s2_submission_unauthenticated_401` | NFR-07 · SR-15 | `POST /api/leave-requests` |
| QA-042 | E-02-S2 AC-6 | `qa_e02_s2_end_date_before_start_date_422` | NFR-07 · UX-02 | `POST /api/leave-requests` |
| QA-043 | E-02-S3 AC-1 | `qa_e02_s3_error_beside_offending_field` | UX-02 · NFR-07 | `POST /api/leave-requests` |
| QA-044 | E-02-S3 AC-2 | `qa_e02_s3_form_keeps_what_was_typed` | UX-02 · NFR-07 | `POST /api/leave-requests` |
| QA-045 | E-02-S3 AC-3 | `qa_e02_s3_422_names_the_bad_field` | UX-02 · NFR-07 | `POST /api/leave-requests` |
| QA-046 | E-02-S3 AC-4 | `qa_e02_s3_error_is_never_a_stack_trace` | NFR-07 · BR-9 | `POST /api/leave-requests` |
| QA-047 | E-02-S4 AC-1 | `qa_e02_s4_over_balance_submission_409` | SR-04 · INV-3 · BR-4 · **I-3** | `POST /api/leave-requests` |
| QA-048 | E-02-S4 AC-2 | `qa_e02_s4_over_balance_submission_names_reason` | SR-04 · NFR-07 | `POST /api/leave-requests` |
| QA-049 | E-02-S4 AC-3 | `qa_e02_s4_over_balance_submission_reserves_nothing` | SR-03 · SR-04 | `POST /api/leave-requests` |
| QA-050 | E-02-S4 AC-4 | `qa_e02_s4_within_balance_request_accepted` | SR-04 · A-4 | `POST /api/leave-requests` |
| QA-051 | E-02-S5 AC-1 | `qa_e02_s5_overlap_refused_409` | SR-07 · INV-4 · BR-7 · **I-2** | `POST /api/leave-requests` |
| QA-052 | E-02-S5 AC-2 | `qa_e02_s5_overlap_on_last_day_refused_409` | SR-07 · INV-4 · A-5 · **I-2** | `POST /api/leave-requests` |
| QA-053 | E-02-S5 AC-3 | `qa_e02_s5_overlap_refusal_names_reason` | SR-07 · NFR-07 | `POST /api/leave-requests` |
| QA-054 | E-02-S5 AC-4 | `qa_e02_s5_non_overlapping_request_accepted` | SR-07 · A-5 | `POST /api/leave-requests` |
| QA-055 | E-02-S5 AC-5 | `qa_e02_s5_overlap_refusal_moves_no_days` | SR-03 · SR-07 · INV-8 | `POST /api/leave-requests` |
| QA-056 | E-02-S6 AC-1 | `qa_e02_s6_preview_shows_year_split` | SR-01, INV-1, REL-6 · SRS §6.2 | `POST /api/leave-requests/preview` |
| QA-057 | E-02-S6 AC-2 | `qa_e02_s6_single_year_preview_shows_one_portion` | REL-6 · SR-02 | `POST /api/leave-requests/preview` |
| QA-058 | E-02-S6 AC-3 | `qa_e02_s6_submitted_year_crossing_holds_split_rows` | REL-6 · INV-1 | `GET /api/leave-requests/:id` |
| QA-059 | E-02-S6 AC-4 | `qa_e02_s6_split_alone_is_not_a_refusal` | SR-05 · BR-5 | `POST /api/leave-requests` |

### 2.3 E-03 — Requests And Request Records

| Checkpoint | Story · criterion | Test name | Proves | Endpoint |
|------------|-------------------|-----------|--------|----------|
| QA-060 | E-03-S1 AC-1 | `qa_e03_s1_list_shows_only_my_requests` | SR-12 · SR-14 · REL-2 | `GET /api/leave-requests` |
| QA-061 | E-03-S1 AC-2 | `qa_e03_s1_list_filtered_by_status` | FR-12 · mentor Build 8 | `GET /api/leave-requests` |
| QA-062 | E-03-S1 AC-3 | `qa_e03_s1_list_is_paged` | FR-12 · mentor Build 8 | `GET /api/leave-requests` |
| QA-063 | E-03-S1 AC-4 | `qa_e03_s1_list_returns_200` | FR-12 · NFR-07 | `GET /api/leave-requests` |
| QA-064 | E-03-S1 AC-5 | `qa_e03_s1_list_unauthenticated_401` | NFR-07 · SR-15 | `GET /api/leave-requests` |
| QA-065 | E-03-S2 AC-1 | `qa_e03_s2_detail_shows_working_days` | SR-01 · FR-11 | `GET /api/leave-requests/:id` |
| QA-066 | E-03-S2 AC-2 | `qa_e03_s2_detail_working_days_exclude_weekend` | SR-01 · NFR-11 | `GET /api/leave-requests/:id` |
| QA-067 | E-03-S2 AC-3 | `qa_e03_s2_own_detail_returns_200` | FR-11 · NFR-07 | `GET /api/leave-requests/:id` |
| QA-068 | E-03-S2 AC-4 | `qa_e03_s2_other_employee_detail_404` | SR-14 · NFR-13 · BR-14 | `GET /api/leave-requests/:id` |
| QA-069 | E-03-S3 AC-1 | `qa_e03_s3_detail_shows_balance_impact` | FR-11 · SR-03 · INV-2 | `GET /api/leave-requests/:id` |
| QA-070 | E-03-S3 AC-2 | `qa_e03_s3_pending_impact_is_not_deducted` | SR-03 · INV-8 | `GET /api/leave-requests/:id` |
| QA-071 | E-03-S3 AC-3 | `qa_e03_s3_approved_impact_is_deducted` | SR-03 · INV-8 | `GET /api/leave-requests/:id` |
| QA-072 | E-03-S4 AC-1 | `qa_e03_s4_detail_shows_decision_history` | SR-13 · BR-13 · INV-7 | `GET /api/leave-requests/:id` |
| QA-073 | E-03-S4 AC-2 | `qa_e03_s4_hr_sees_comment_and_decider` | SR-13 · SR-16 | `GET /api/hr/leave-requests/:id` |
| QA-074 | E-03-S4 AC-3 | `qa_e03_s4_pending_has_no_decider` | INV-7 · SR-08 | `GET /api/leave-requests/:id` |
| QA-075 | E-03-S4 AC-4 | `qa_e03_s4_decided_has_decider_and_time` | INV-7 · SR-13 | `GET /api/leave-requests/:id` |
| QA-076 | E-03-S4 AC-5 | `qa_e03_s4_rejected_always_has_comment` | INV-6 · SR-10 | `GET /api/leave-requests/:id` |
| QA-077 | E-03-S4 AC-6 | `qa_e03_s4_cancelled_request_still_retrievable` | SR-12 · INV-9 | `GET /api/leave-requests/:id` |
| QA-078 | E-03-S4 AC-7 | `qa_e03_s4_rejected_request_still_retrievable` | SR-12 · INV-9 | `GET /api/leave-requests/:id` |
| QA-079 | E-03-S5 AC-1 | `qa_e03_s5_reason_visible_in_details` | FR-02 · D-P1-22 | `GET /api/manager/leave-requests/:id` |
| QA-080 | E-03-S5 AC-2 | `qa_e03_s5_reason_absent_from_pending_list` | FR-02 · D-P1-22 | `GET /api/manager/leave-requests` |
| QA-081 | E-03-S5 AC-3 | `qa_e03_s5_pending_list_shows_name_type_dates_working_days` | FR-02 · UX-03 · D-P1-22 | `GET /api/manager/leave-requests` |
| QA-082 | E-03-S5 AC-4 | `qa_e03_s5_hr_sees_the_reason` | FR-02 · SR-16 | `GET /api/hr/leave-requests/:id` |
| QA-083 | E-03-S6 AC-1 | `qa_e03_s6_cancel_pending_request` | SR-08 · FR-05 · BR-8 · A-6 | `POST /api/leave-requests/:id/cancel` |
| QA-084 | E-03-S6 AC-2 | `qa_e03_s6_cancel_leaves_balance_unchanged` | SR-03 · INV-8 | `POST /api/leave-requests/:id/cancel` |
| QA-085 | E-03-S6 AC-3 | `qa_e03_s6_cancel_unauthenticated_401` | NFR-07 · SR-15 | `POST /api/leave-requests/:id/cancel` |
| QA-086 | E-03-S6 AC-4 | `qa_e03_s6_cancel_other_employee_404` | SR-08 · SR-14 | `POST /api/leave-requests/:id/cancel` |
| QA-087 | E-03-S7 AC-1 | `qa_e03_s7_cancel_after_approval_409` | SR-08 · INV-9 · A-6 | `POST /api/leave-requests/:id/cancel` |
| QA-088 | E-03-S7 AC-2 | `qa_e03_s7_cancel_after_rejection_409` | SR-08 · INV-9 · A-6 | `POST /api/leave-requests/:id/cancel` |
| QA-089 | E-03-S7 AC-3 | `qa_e03_s7_refused_cancel_leaves_status_unchanged` | INV-7 · INV-9 | `POST /api/leave-requests/:id/cancel` |
| QA-090 | E-03-S8 AC-1 | `qa_e03_s8_exactly_four_statuses` | SR-08 · BR-12 · D-P1-08 | *(model)* |
| QA-091 | E-03-S8 AC-2 | `qa_e03_s8_cancelled_request_retained` | SR-12 · INV-9 · BR-12 | `GET /api/leave-requests/:id` |
| QA-092 | E-03-S8 AC-3 | `qa_e03_s8_rejected_request_retained` | SR-12 · INV-9 · BR-12 | `GET /api/leave-requests/:id` |
| QA-093 | E-03-S8 AC-4 | `qa_e03_s8_cancelled_listed_with_status` | SR-12 · SR-08 | `GET /api/leave-requests` |
| QA-094 | E-03-S8 AC-5 | `qa_e03_s8_status_is_current_and_final` | SR-08 · INV-7 | `GET /api/leave-requests/:id` |
| QA-095 | E-03-S9 AC-1 | `qa_e03_s9_overlap_on_last_day_refused` | SR-07 · INV-4 · BR-7 · A-5 | `POST /api/leave-requests` |
| QA-096 | E-03-S9 AC-2 | `qa_e03_s9_overlap_refusal_names_reason` | SR-07 · NFR-07 | `POST /api/leave-requests` |
| QA-097 | E-03-S9 AC-3 | `qa_e03_s9_overlap_refusal_moves_no_days` | SR-03 · SR-07 · INV-8 | `POST /api/leave-requests` |
| QA-098 | E-03-S9 AC-4 | `qa_e03_s9_different_employees_may_overlap` | SR-07 · INV-4 | `POST /api/leave-requests` |
| QA-099 | E-03-S10 AC-1 | `qa_e03_s10_empty_request_list_says_what_to_do` | UX-04 · FR-11 | `GET /api/leave-requests` |
| QA-100 | E-03-S10 AC-2 | `qa_e03_s10_empty_message_names_the_action` | UX-04 | `GET /api/leave-requests` |
| QA-101 | E-03-S10 AC-3 | `qa_e03_s10_empty_list_invents_no_record` | UX-04 · SR-12 | `GET /api/leave-requests` |

### 2.4 E-04 — Manager Decision

| Checkpoint | Story · criterion | Test name | Proves | Endpoint |
|------------|-------------------|-----------|--------|----------|
| QA-102 | E-04-S1 AC-1 | `qa_e04_s1_pending_list_excludes_decided` | UX-03 · SR-09 | `GET /api/manager/leave-requests` |
| QA-103 | E-04-S1 AC-2 | `qa_e04_s1_pending_list_is_own_team_only` | SR-09 · BR-9 · A-2 | `GET /api/manager/leave-requests` |
| QA-104 | E-04-S1 AC-3 | `qa_e04_s1_pending_list_returns_200` | FR-02 · NFR-07 | `GET /api/manager/leave-requests` |
| QA-105 | E-04-S1 AC-4 | `qa_e04_s1_employee_calling_manager_list_403` | SR-09 · NFR-06 | `GET /api/manager/leave-requests` |
| QA-106 | E-04-S1 AC-5 | `qa_e04_s1_manager_list_unauthenticated_401` | NFR-07 · SR-15 | `GET /api/manager/leave-requests` |
| QA-107 | E-04-S2 AC-1 | `qa_e04_s2_detail_shows_requested_working_days` | SR-01 · FR-02 | `GET /api/manager/leave-requests/:id` |
| QA-108 | E-04-S2 AC-2 | `qa_e04_s2_detail_working_days_exclude_weekend` | SR-01 · NFR-11 · **I-1** | `GET /api/manager/leave-requests/:id` |
| QA-109 | E-04-S2 AC-3 | `qa_e04_s2_own_team_detail_returns_200` | FR-02 · NFR-07 | `GET /api/manager/leave-requests/:id` |
| QA-110 | E-04-S2 AC-4 | `qa_e04_s2_other_team_detail_404` | SR-09 · SR-14 | `GET /api/manager/leave-requests/:id` |
| QA-111 | E-04-S3 AC-1 | `qa_e04_s3_current_and_projected_balance_shown` | FR-02 · SR-05 · INV-3 · A-2 | `GET /api/manager/leave-requests/:id` |
| QA-112 | E-04-S3 AC-2 | `qa_e04_s3_multi_year_balance_shown_per_year` | FR-02 · SR-05 · INV-1 | `GET /api/manager/leave-requests/:id` |
| QA-113 | E-04-S3 AC-3 | `qa_e04_s3_projection_does_not_move_balance` | SR-03 · INV-8 | `GET /api/manager/leave-requests/:id` |
| QA-114 | E-04-S3 AC-4 | `qa_e04_s3_projection_may_be_below_zero` | INV-3 · SR-04 | `GET /api/manager/leave-requests/:id` |
| QA-115 | E-04-S4 AC-1 | `qa_e04_s4_approve_with_optional_comment` | FR-02 · SR-10 · UX-03 · A-2 | `POST .../approve` |
| QA-116 | E-04-S4 AC-2 | `qa_e04_s4_comment_box_on_the_decision_step` | UX-03 · FR-02 | *(web)* |
| QA-117 | E-04-S4 AC-3 | `qa_e04_s4_approval_moves_the_balance` | SR-03 · INV-8 · A-4 | `POST .../approve` |
| QA-118 | E-04-S4 AC-4 | `qa_e04_s4_approval_comment_is_stored` | SR-10 · BR-10 | `POST .../approve` |
| QA-119 | E-04-S4 AC-5 | `qa_e04_s4_approve_unauthenticated_401` | NFR-07 · SR-15 | `POST .../approve` |
| QA-120 | E-04-S4 AC-6 | `qa_e04_s4_employee_calling_approve_403` | SR-09 · NFR-06 | `POST .../approve` |
| QA-121 | E-04-S4 AC-7 | `qa_e04_s4_approve_other_team_404` | SR-09 · SR-14 | `POST .../approve` |
| QA-122 | E-04-S4 AC-8 | `qa_e04_s4_approve_already_decided_409` | SR-09 · INV-7 | `POST .../approve` |
| QA-123 | E-04-S5 AC-1 | `qa_e04_s5_reject_with_comment` | FR-02 · SR-10 · INV-6 · A-3 | `POST .../reject` |
| QA-124 | E-04-S5 AC-2 | `qa_e04_s5_reject_without_comment_422` | SR-10 · INV-6 · A-3 | `POST .../reject` |
| QA-125 | E-04-S5 AC-3 | `qa_e04_s5_rejection_leaves_balance_unchanged` | SR-03 · INV-8 | `POST .../reject` |
| QA-126 | E-04-S5 AC-4 | `qa_e04_s5_rejected_request_carries_comment` | INV-6 · SR-10 | `POST .../reject` |
| QA-127 | E-04-S5 AC-5 | `qa_e04_s5_reject_unauthenticated_401` | NFR-07 · SR-15 | `POST .../reject` |
| QA-128 | E-04-S5 AC-6 | `qa_e04_s5_reject_other_team_404` | SR-09 · SR-14 | `POST .../reject` |
| QA-129 | E-04-S5 AC-7 | `qa_e04_s5_reject_already_decided_409` | SR-09 · INV-7 | `POST .../reject` |
| QA-130 | E-04-S6 AC-1 | `qa_e04_s6_employee_sees_the_comment` | SR-10 · BR-10 | `GET /api/leave-requests/:id` |
| QA-131 | E-04-S6 AC-2 | `qa_e04_s6_hr_sees_the_comment` | SR-10 · SR-16 · BR-10 | `GET /api/hr/leave-requests/:id` |
| QA-132 | E-04-S6 AC-3 | `qa_e04_s6_letter_carries_no_comment` | SR-10 · FR-06 · BR-10 | `GET /api/leave-requests/:id/letter` |
| QA-133 | E-04-S6 AC-4 | `qa_e04_s6_comment_still_stored_on_request` | SR-10 · SR-13 | `GET /api/leave-requests/:id` |
| QA-134 | E-04-S7 AC-1 | `qa_e04_s7_approve_over_balance_409` | SR-04 · INV-3 · BR-4 · A-4 · **I-3** | `POST .../approve` |
| QA-135 | E-04-S7 AC-2 | `qa_e04_s7_refused_approval_leaves_balance_unchanged` | SR-03 · INV-3 · INV-8 | `POST .../approve` |
| QA-136 | E-04-S7 AC-3 | `qa_e04_s7_refused_approval_leaves_request_pending` | INV-7 · SR-08 | `POST .../approve` |
| QA-137 | E-04-S7 AC-4 | `qa_e04_s7_approval_exactly_at_balance_succeeds` | SR-04 · INV-3 · SR-03 | `POST .../approve` |
| QA-138 | E-04-S8 AC-1 | `qa_e04_s8_approve_overlap_409` | SR-07 · INV-4 · BR-7 · A-5 · **I-2** | `POST .../approve` |
| QA-139 | E-04-S8 AC-2 | `qa_e04_s8_approve_overlap_on_last_day_409` | SR-07 · INV-4 · A-5 · **I-2** | `POST .../approve` |
| QA-140 | E-04-S8 AC-3 | `qa_e04_s8_overlap_refusal_leaves_balance_unchanged` | SR-03 · INV-8 · SR-07 | `POST .../approve` |
| QA-141 | E-04-S8 AC-4 | `qa_e04_s8_overlap_refusal_leaves_request_pending` | INV-7 · SR-08 | `POST .../approve` |
| QA-142 | E-04-S9 AC-1 | `qa_e04_s9_approve_short_year_refused` | SR-05 · FR-10 · SRS §6.2 Case B | `POST .../approve` |
| QA-143 | E-04-S9 AC-2 | `qa_e04_s9_short_year_refusal_changes_no_balance` | SR-05 · SR-03 · INV-8 · INV-3 | `POST .../approve` |
| QA-144 | E-04-S9 AC-3 | `qa_e04_s9_short_year_refusal_leaves_request_pending` | INV-7 · SR-08 | `POST .../approve` |
| QA-145 | E-04-S9 AC-4 | `qa_e04_s9_multi_year_approval_splits_the_deduction` | SR-05 · SR-01 · INV-1 · SRS §6.2 Case A | `POST .../approve` |
| QA-146 | E-04-S9 AC-5 | `qa_e04_s9_short_year_refusal_says_no_partial_approval` | SR-05 · FR-10 · BR-5 | `POST .../approve` |
| QA-147 | E-04-S10 AC-1 | `qa_e04_s10_self_approval_409` | SR-09 · INV-5 · BR-9 · A-2 | `POST .../approve` |
| QA-148 | E-04-S10 AC-2 | `qa_e04_s10_self_rejection_409` | SR-09 · INV-5 · BR-9 · A-2 | `POST .../reject` |
| QA-149 | E-04-S10 AC-3 | `qa_e04_s10_self_decision_leaves_no_decider` | INV-5, INV-7 · SR-08 | `POST .../approve` |
| QA-150 | E-04-S10 AC-4 | `qa_e04_s10_decider_never_equals_owner` | INV-5, INV-5a · REL-4 | *(model)* |
| QA-151 | E-04-S10 AC-5 | `qa_e04_s10_manager_request_named_by_its_decider` | SR-13 · INV-5 | `GET /api/leave-requests/:id` |
| QA-152 | E-04-S11 AC-1 | `qa_e04_s11_approve_other_team_404` | SR-09 · SR-14 · A-2 | `POST .../approve` |
| QA-153 | E-04-S11 AC-2 | `qa_e04_s11_reject_other_team_404` | SR-09 · SR-14 · A-2 | `POST .../reject` |
| QA-154 | E-04-S11 AC-3 | `qa_e04_s11_other_team_404_does_not_confirm_existence` | SR-14 · NFR-13 · BR-14 | `POST .../approve` |
| QA-155 | E-04-S11 AC-4 | `qa_e04_s11_other_team_detail_404` | SR-09 · SR-14 | `GET /api/manager/leave-requests/:id` |

### 2.5 E-05 — Approval Letters

| Checkpoint | Story · criterion | Test name | Proves | Endpoint |
|------------|-------------------|-----------|--------|----------|
| QA-156 | E-05-S1 AC-1 | `qa_e05_s1_letter_returns_200_pdf` | SR-19 · FR-06 · BR-19 | `GET /api/leave-requests/:id/letter` |
| QA-157 | E-05-S1 AC-2 | `qa_e05_s1_letter_for_pending_request_404` | SR-19 · FR-06 | `GET /api/leave-requests/:id/letter` |
| QA-158 | E-05-S1 AC-3 | `qa_e05_s1_letter_unauthenticated_401` | NFR-07 · SR-15 | `GET /api/leave-requests/:id/letter` |
| QA-159 | E-05-S1 AC-4 | `qa_e05_s1_letter_is_the_only_non_json_route` | SR-19 · FR-06 | `GET /api/leave-requests/:id/letter` |
| QA-160 | E-05-S2 AC-1 | `qa_e05_s2_letter_has_exactly_seven_fields` | SR-18 · BR-18 · A-7 | `GET .../letter` |
| QA-161 | E-05-S2 AC-2 | `qa_e05_s2_english_letter_is_english` | SR-18 · SR-20 | `GET .../letter` |
| QA-162 | E-05-S2 AC-3 | `qa_e05_s2_bangla_letter_has_same_seven_fields` | SR-18 · SR-20 · NFR-14 | `GET .../letter` |
| QA-163 | E-05-S2 AC-4 | `qa_e05_s2_both_locales_carry_the_same_fields` | SR-18 · BR-18 | `GET .../letter` |
| QA-164 | E-05-S2 AC-5 | `qa_e05_s2_letter_has_no_letterhead_address_or_signature` | SR-18 · D-P1-14 | `GET .../letter` |
| QA-165 | E-05-S3 AC-1 | `qa_e05_s3_letter_contains_no_placeholder` | INV-10 · SR-18 · **I-4** | `GET .../letter` |
| QA-166 | E-05-S3 AC-2 | `qa_e05_s3_letter_does_not_say_dear_placeholder_name` | INV-10 · SR-18 · **I-4** | `GET .../letter` |
| QA-167 | E-05-S3 AC-3 | `qa_e05_s3_letter_fields_come_from_the_request` | INV-10 · SR-19 | `GET .../letter` |
| QA-168 | E-05-S3 AC-4 | `qa_e05_s3_letter_with_comment_has_no_placeholder` | INV-10 · SR-10 | `GET .../letter` |
| QA-169 | E-05-S4 AC-1 | `qa_e05_s4_bangla_name_prints_correctly` | SR-20 · NFR-14 · A-7 | `GET .../letter` |
| QA-170 | E-05-S4 AC-2 | `qa_e05_s4_english_name_prints_correctly` | SR-20 · NFR-14 | `GET .../letter` |
| QA-171 | E-05-S4 AC-3 | `qa_e05_s4_bangla_name_round_trips` | SR-20 · NFR-14 · BR-20 | *(model + API)* |
| QA-172 | E-05-S4 AC-4 | `qa_e05_s4_bangla_search_finds_the_record` | SR-20 · BR-20 · NFR-14 | `GET /api/hr/leave-requests` |
| QA-173 | E-05-S5 AC-1 | `qa_e05_s5_multi_year_letter_shows_the_split` | SR-05, INV-1 · SRS §6.2 | `GET .../letter` |
| QA-174 | E-05-S5 AC-2 | `qa_e05_s5_single_year_letter_shows_total_days` | SR-05 · FR-10 | `GET .../letter` |
| QA-175 | E-05-S5 AC-3 | `qa_e05_s5_letter_portions_sum_to_the_total` | INV-1 · SR-05 | `GET .../letter` |
| QA-176 | E-05-S6 AC-1 | `qa_e05_s6_letter_generated_each_time_from_the_request` | SR-19 · FR-06 · BR-19 | `GET .../letter` |
| QA-177 | E-05-S6 AC-2 | `qa_e05_s6_no_stored_pdf_copy_exists` | SR-19 · BR-19 · D-P1-15 | *(storage)* |
| QA-178 | E-05-S6 AC-3 | `qa_e05_s6_letter_fields_come_from_the_request_record` | SR-19 · INV-10 · P-5 | `GET .../letter` |
| QA-179 | E-05-S6 AC-4 | `qa_e05_s6_rejected_request_letter_404_no_file` | SR-19 · FR-06 | `GET .../letter` |
| QA-180 | E-05-S7 AC-1 | `qa_e05_s7_manager_cannot_open_another_letter` | SR-19 · SR-14 · FR-06 | `GET .../letter` |
| QA-181 | E-05-S7 AC-2 | `qa_e05_s7_hr_cannot_open_any_letter` | SR-16, SR-19 · BR-16 · D-P1-15 | `GET .../letter` |
| QA-182 | E-05-S7 AC-3 | `qa_e05_s7_letter_refusal_does_not_confirm_existence` | SR-14 · NFR-13 · BR-14 | `GET .../letter` |
| QA-183 | E-05-S7 AC-4 | `qa_e05_s7_owner_can_open_their_own_letter` | SR-19 · FR-06 | `GET .../letter` |
| QA-184 | E-05-S8 AC-1 | `qa_e05_s8_leave_type_specific_template_is_used` | REL-9 · SR-18 | `GET .../letter` |
| QA-185 | E-05-S8 AC-2 | `qa_e05_s8_generic_template_is_the_fallback` | REL-9 · SR-18 | `GET .../letter` |
| QA-186 | E-05-S8 AC-3 | `qa_e05_s8_chosen_template_is_active` | REL-9 · SRS §3.6 | `GET .../letter` |
| QA-187 | E-05-S8 AC-4 | `qa_e05_s8_template_rendering_has_the_seven_fields` | SR-18 · INV-10 | `GET .../letter` |

### 2.6 E-06 — Access, Accounts And The Demo Dataset

| Checkpoint | Story · criterion | Test name | Proves | Endpoint |
|------------|-------------------|-----------|--------|----------|
| QA-188 | E-06-S1 AC-1 | `qa_e06_s1_login_with_correct_credentials_200` | SR-15 · FR-07 · BR-15 | `POST /api/auth/login` |
| QA-189 | E-06-S1 AC-2 | `qa_e06_s1_login_wrong_password_401` | NFR-07 · FR-07 | `POST /api/auth/login` |
| QA-190 | E-06-S1 AC-3 | `qa_e06_s1_login_malformed_body_422` | NFR-07 · FR-07 | `POST /api/auth/login` |
| QA-191 | E-06-S1 AC-4 | `qa_e06_s1_login_response_carries_identity_and_role` | SR-15 · FR-07 | `POST /api/auth/login` |
| QA-192 | E-06-S2 AC-1 | `qa_e06_s2_employee_role_read_from_account` | SR-15 · REL-4 · D-P1-18 | `POST /api/auth/login` |
| QA-193 | E-06-S2 AC-2 | `qa_e06_s2_manager_role_read_from_account` | SR-15 · REL-4 · D-P1-18 | `POST /api/auth/login` |
| QA-194 | E-06-S2 AC-3 | `qa_e06_s2_hr_officer_role_read_from_account` | SR-15 · REL-4 · D-P1-18 | `POST /api/auth/login` |
| QA-195 | E-06-S2 AC-4 | `qa_e06_s2_role_in_request_body_is_ignored` | SR-15 · REL-4 · D-P1-18 | `POST /api/auth/login` |
| QA-196 | E-06-S2 AC-5 | `qa_e06_s2_no_route_sets_a_role` | SR-15 · BR-15 · SRS §2.6 | *(no route)* |
| QA-197 | E-06-S3 AC-1 | `qa_e06_s3_other_employee_record_404` | SR-14 · BR-14 · NFR-13 · A-8 | `GET /api/leave-requests/:id` |
| QA-198 | E-06-S3 AC-2 | `qa_e06_s3_refusal_is_404_never_403` | SR-14 · NFR-13 · BR-14 | `GET /api/leave-requests/:id` |
| QA-199 | E-06-S3 AC-3 | `qa_e06_s3_own_list_holds_only_own_requests` | SR-14 · REL-2 · A-8 | `GET /api/leave-requests` |
| QA-200 | E-06-S3 AC-4 | `qa_e06_s3_out_of_scope_record_is_404` | SR-14 · SR-16 · NFR-13 | `GET /api/leave-requests/:id` |
| QA-201 | E-06-S4 AC-1 | `qa_e06_s4_manager_sees_own_team_only` | SR-09 · SR-14 · A-8 | `GET /api/manager/leave-requests` |
| QA-202 | E-06-S4 AC-2 | `qa_e06_s4_other_team_detail_404` | SR-09 · SR-14 · A-8 | `GET /api/manager/leave-requests/:id` |
| QA-203 | E-06-S4 AC-3 | `qa_e06_s4_own_team_detail_returns_200` | SR-09 · FR-12 | `GET /api/manager/leave-requests/:id` |
| QA-204 | E-06-S4 AC-4 | `qa_e06_s4_manager_sees_own_request_but_cannot_decide_it` | SR-09 · INV-5 · BR-9 | `GET /api/manager/leave-requests` |
| QA-205 | E-06-S5 AC-1 | `qa_e06_s5_hr_reads_every_request` | SR-16 · FR-12 · BR-16 · BN-3 | `GET /api/hr/leave-requests` |
| QA-206 | E-06-S5 AC-2 | `qa_e06_s5_hr_reads_every_balance` | SR-16 · FR-03 · BR-16 | `GET /api/hr/balances` |
| QA-207 | E-06-S5 AC-3 | `qa_e06_s5_hr_reads_one_request_with_history` | SR-16 · SR-13 · FR-11 | `GET /api/hr/leave-requests/:id` |
| QA-208 | E-06-S5 AC-4 | `qa_e06_s5_hr_has_no_write_route` | SR-16 · D-P1-11 · A-9 · NFR-06 | `POST .../approve` |
| QA-209 | E-06-S5 AC-5 | `qa_e06_s5_hr_read_changes_no_balance` | SR-03 · INV-8 · SR-16 | `GET /api/hr/balances` |
| QA-210 | E-06-S6 AC-1 | `qa_e06_s6_hr_letter_404` | SR-16, SR-19 · FR-06 · BR-16 | `GET .../letter` |
| QA-211 | E-06-S6 AC-2 | `qa_e06_s6_hr_record_carries_no_letter_content` | SR-16 · BR-16 · FR-06 | `GET /api/hr/leave-requests/:id` |
| QA-212 | E-06-S6 AC-3 | `qa_e06_s6_hr_letter_refusal_does_not_confirm_existence` | SR-14 · NFR-13 · BR-14 | `GET .../letter` |
| QA-213 | E-06-S6 AC-4 | `qa_e06_s6_owner_letter_still_200` | SR-19 · FR-06 · SR-16 | `GET .../letter` |
| QA-214 | E-06-S7 AC-1 | `qa_e06_s7_employee_list_is_paged` | FR-12 · mentor Build 8 | `GET /api/leave-requests` |
| QA-215 | E-06-S7 AC-2 | `qa_e06_s7_manager_list_is_paged` | FR-12 · mentor Build 8 | `GET /api/manager/leave-requests` |
| QA-216 | E-06-S7 AC-3 | `qa_e06_s7_hr_list_is_paged` | FR-12 · mentor Build 8 | `GET /api/hr/leave-requests` |
| QA-217 | E-06-S7 AC-4 | `qa_e06_s7_balances_list_is_paged` | FR-12 · mentor Build 8 | `GET /api/balances` |
| QA-218 | E-06-S7 AC-5 | `qa_e06_s7_list_filter_restricts_the_result` | FR-12 · mentor Build 8 · SR-16 | `GET /api/hr/leave-requests` |
| QA-219 | E-06-S7 AC-6 | `qa_e06_s7_page_number_returns_that_page` | FR-12 · mentor Build 8 | `GET /api/leave-requests` |
| QA-220 | E-06-S8 AC-1 | `qa_e06_s8_empty_manager_list_says_what_to_do` | UX-04 · SR-09 | `GET /api/manager/leave-requests` |
| QA-221 | E-06-S8 AC-2 | `qa_e06_s8_empty_hr_list_says_what_to_do` | UX-04 · SR-16 | `GET /api/hr/leave-requests` |
| QA-222 | E-06-S8 AC-3 | `qa_e06_s8_empty_balances_list_says_what_to_do` | UX-04 · SR-02 | `GET /api/balances` |
| QA-223 | E-06-S8 AC-4 | `qa_e06_s8_empty_message_names_the_available_action` | UX-04 | *(web)* |
| QA-224 | E-06-S9 AC-1 | `qa_e06_s9_page_readable_on_a_phone` | UX-04 · mentor Code and Git 6 | *(web)* |
| QA-225 | E-06-S9 AC-2 | `qa_e06_s9_page_operable_with_keyboard_alone` | UX-04 · mentor Code and Git 6 | *(web)* |
| QA-226 | E-06-S9 AC-3 | `qa_e06_s9_every_input_has_a_real_label` | UX-04 · mentor Code and Git 6 | *(web)* |
| QA-227 | E-06-S9 AC-4 | `qa_e06_s9_no_filler_gradients_or_emoji_icons` | UX-04 · mentor Code and Git 6 | *(web)* |
| QA-228 | E-06-S10 AC-1 | `qa_e06_s10_bangla_search_finds_the_record` | SR-20 · BR-20 · NFR-14 | `GET /api/hr/leave-requests` |
| QA-229 | E-06-S10 AC-2 | `qa_e06_s10_english_search_finds_the_record` | SR-20 · BR-20 · NFR-14 | `GET /api/hr/leave-requests` |
| QA-230 | E-06-S10 AC-3 | `qa_e06_s10_bangla_name_round_trips` | SR-20 · NFR-14 · BR-20 | *(model + API)* |
| QA-231 | E-06-S10 AC-4 | `qa_e06_s10_manager_search_is_limited_to_own_team` | SR-09 · SR-14 · SR-20 | `GET /api/manager/leave-requests` |
| QA-232 | E-06-S11 AC-1 | `qa_e06_s11_seed_holds_exactly_the_seeded_accounts` | FR-08 · SR-17 · BR-17 · D-P1-19 | *(seed)* |
| QA-233 | E-06-S11 AC-2 | `qa_e06_s11_every_employee_has_exactly_one_manager` | SR-17 · REL-1 · BR-17 | *(seed)* |
| QA-234 | E-06-S11 AC-3 | `qa_e06_s11_hierarchy_is_a_finite_tree_with_one_root` | SR-17 · REL-1 · INV-5a | *(seed)* |
| QA-235 | E-06-S11 AC-4 | `qa_e06_s11_hr_officer_has_no_manager` | SR-17 · REL-1 · BR-17 | *(seed)* |
| QA-236 | E-06-S11 AC-5 | `qa_e06_s11_seed_has_no_top_manager_request` | D-P1-39 · SR-17 | *(seed)* |
| QA-237 | E-06-S12 AC-1 | `qa_e06_s12_no_account_creation_route` | FR-08 · D-P1-19 · BR-15 | *(no route)* |
| QA-238 | E-06-S12 AC-2 | `qa_e06_s12_no_role_change_route` | SR-15 · FR-07 · BR-15 | *(no route)* |
| QA-239 | E-06-S12 AC-3 | `qa_e06_s12_no_password_reset_route` | FR-08 · D-P1-19 | *(no route)* |
| QA-240 | E-06-S12 AC-4 | `qa_e06_s12_no_team_assignment_route` | FR-08 · D-P1-20 · SR-17 | *(no route)* |
| QA-241 | E-06-S12 AC-5 | `qa_e06_s12_seeded_accounts_unchanged` | FR-08 · SR-17 · D-P1-19 | *(seed)* |
| QA-242 | E-06-S13 AC-1 | `qa_e06_s13_password_stored_as_a_hash` | FR-08 · mentor Build 5 | *(storage)* |
| QA-243 | E-06-S13 AC-2 | `qa_e06_s13_password_minimum_length_eight` | FR-08 · SRS §3.1 | *(seed)* |
| QA-244 | E-06-S13 AC-3 | `qa_e06_s13_no_plaintext_password_in_seed_or_repo` | FR-08 · mentor Build 5 · NFR-05 | *(repo)* |
| QA-245 | E-06-S13 AC-4 | `qa_e06_s13_initial_passwords_come_from_environment_only` | FR-08 · mentor Build 5 · NFR-05 | *(repo)* |
| QA-246 | E-06-S13 AC-5 | `qa_e06_s13_logs_hold_no_passwords_or_tokens` | NFR-09 · BR-9 · mentor Build 10 | *(runtime)* |
| QA-247 | E-06-S14 AC-1 | `qa_e06_s14_every_account_has_a_fixed_manager` | SR-17 · REL-1 · BR-17 | *(seed)* |
| QA-248 | E-06-S14 AC-2 | `qa_e06_s14_no_team_assignment_change_route` | SR-17 · FR-08 · D-P1-20 | *(no route)* |
| QA-249 | E-06-S14 AC-3 | `qa_e06_s14_no_user_manages_themselves` | INV-5a · SR-17 · REL-1 | *(seed)* |
| QA-250 | E-06-S14 AC-4 | `qa_e06_s14_hr_write_to_assignment_403` | SR-16 · D-P1-20 · NFR-06 | *(no route)* |
| QA-251 | E-06-S15 AC-1 | `qa_e06_s15_request_names_exactly_one_leave_type` | REL-3 · SR-11 · FR-03 | `GET /api/leave-requests/:id` |
| QA-252 | E-06-S15 AC-2 | `qa_e06_s15_balance_keyed_by_type_and_year` | REL-5, REL-8 · SR-02 | `GET /api/balances` |
| QA-253 | E-06-S15 AC-3 | `qa_e06_s15_portion_deducts_from_its_own_balance` | REL-7 · SR-05 · INV-2 | `POST .../approve` |
| QA-254 | E-06-S15 AC-4 | `qa_e06_s15_missing_balance_for_a_touched_year_refuses` | INV-2 · SR-05 · INV-3 | `POST .../approve` |
| QA-255 | E-06-S15 AC-5 | `qa_e06_s15_refused_approval_changes_no_balance` | SR-03 · INV-8 · INV-3 | `POST .../approve` |
| QA-256 | E-06-S16 AC-1 | `qa_e06_s16_one_split_row_per_touched_year` | REL-6 · INV-1 · FR-10 | `GET /api/leave-requests/:id` |
| QA-257 | E-06-S16 AC-2 | `qa_e06_s16_single_year_request_has_one_split_row` | REL-6 · SR-05 | `GET /api/leave-requests/:id` |
| QA-258 | E-06-S16 AC-3 | `qa_e06_s16_split_sum_equals_request_working_days` | INV-1 · SR-05 | `GET /api/leave-requests/:id` |
| QA-259 | E-06-S16 AC-4 | `qa_e06_s16_each_portion_names_its_balance` | REL-7 · INV-2 · SR-05 | `GET /api/leave-requests/:id` |
| QA-260 | E-06-S16 AC-5 | `qa_e06_s16_split_rows_survive_with_the_request` | REL-10 · INV-9 · SR-12 | `GET /api/leave-requests/:id` |
| QA-261 | E-06-S1 AC-5 | `qa_e06_s1_login_inactive_account_401_no_token` | SR-15 · FR-07 · NFR-07 · **D-P1-41** | `POST /api/auth/login` |

**261 checkpoints for 261 acceptance criteria. None missing, none orphaned.**

---

## 3. The Four Incidents — Failing-Then-Passing Evidence

The four incidents are the product's proof (BRD A-10; PRD §5.2). Each needs a test that **demonstrably catches the defect** — not merely a passing assertion.

**What "failing-then-passing" means here.** Each checkpoint below is written so that it **fails on the broken system** and **passes on the fixed one**. The failure it catches is named.

### 3.1 I-1 — The weekend was counted as leave

> *"The spreadsheet counted a weekend as leave, so an employee lost three days instead of one."*

| | |
|---|---|
| **Protects** | I-1 · FR-01 · FR-10 · NFR-11 · BR-1 · A-1 |
| **Checkpoint** | **QA-030** — `qa_e02_s1_weekend_excluded_from_preview` |
| **Also at** | **QA-108** — `qa_e04_s2_detail_working_days_exclude_weekend` (the manager's view) |
| **Story** | E-02-S1 (the preview) — the incident's home per the approved plan |

**The failing-then-passing proof.** On the broken system, the preview for Thursday 28 December 2028 → Monday 3 January 2029 reports **5** working days, because 29 December (Friday) and 30 December (Saturday) are counted. The test asserts **3** — the 28th, the 31st, the 1st, the 2nd and the 3rd, minus the weekend. **It fails at 5 and passes at 3.** The same assertion runs against the manager's decision view (QA-108), because the count must be computed by one rule wherever it is displayed (SRS §2.3).

**The defect it catches.** A calendar-day count instead of a working-day count — the exact defect that happened.

### 3.2 I-2 — Two overlapping requests were approved

> *"A manager approved two requests that overlapped by a day."*

| | |
|---|---|
| **Protects** | I-2 · FR-04 · SR-07 · INV-4 · BR-7 · A-5 |
| **Checkpoint** | **QA-052** — `qa_e02_s5_overlap_on_last_day_refused_409` (submission) |
| **Also at** | **QA-051** (`qa_e02_s5_overlap_refused_409`), **QA-095** (`qa_e03_s9_overlap_on_last_day_refused`), **QA-138** and **QA-139** (the approval side) |
| **Story** | E-02-S5 (the overlap refusal) — the incident's home per the approved plan |

**The failing-then-passing proof.** On the broken system, a request starting on the **last day** of an approved request is accepted — the boundary is exclusive on one side and inclusive on the other, so the two requests share a day. The test asserts the submission is refused with **409**. **It fails when the request is accepted and passes when it is refused.** The same boundary is asserted at the approval side (QA-138, QA-139), because the overlap rule is enforced at **both** ends.

**The defect it catches.** A missing overlap check — or one whose boundary excludes the shared day.

### 3.3 I-3 — Four days approved with three left

> *"Another manager approved four days for someone who had only three left."*

| | |
|---|---|
| **Protects** | I-3 · FR-03 · SR-04 · INV-3 · BR-3, BR-4 · A-4 |
| **Checkpoint** | **QA-047** — `qa_e02_s4_over_balance_submission_409` (the employee's side) |
| **Also at** | **QA-134** — `qa_e04_s7_approve_over_balance_409` (the manager's side, the side the incident happened on) |
| **Story** | E-02-S4 (the over-balance refusal) — the incident's home per the approved plan |

**The failing-then-passing proof.** On the broken system, the request for 4 days is accepted against a balance of 3, and the balance then reads **-1**. The test asserts the submission is refused with **409** and that the balance is **unchanged** (QA-049). **It fails when the balance goes to -1 and passes when the request is refused.** At the manager's side (QA-134, QA-135), the approval of the same over-balance request is refused with **409** and the balance is unchanged — which is the point at which the incident actually happened, because the request may have been submitted before another leave was approved.

**The defect it catches.** A balance that is checked at submission but not at approval — the balance can be spent by another approval in between.

### 3.4 I-4 — The letter said "Dear {{name}}"

> *"An approval letter went out that began 'Dear {{name}}', because the template was never filled in."*

| | |
|---|---|
| **Protects** | I-4 · FR-06 · SR-18 · INV-10 · BR-18 · A-7 |
| **Checkpoint** | **QA-165** — `qa_e05_s3_letter_contains_no_placeholder` |
| **Also at** | **QA-166** — `qa_e05_s3_letter_does_not_say_dear_placeholder_name` |
| **Story** | E-05-S3 (the letter with no unresolved placeholder) — the incident's home per the approved plan |

**The failing-then-passing proof.** On the broken system, the rendered PDF contains the literal text `{{name}}` and begins *"Dear {{name}}"*. The test asserts the rendered text contains **no** `{{...}}` substring. **It fails when the placeholder survives and passes when it does not.** QA-166 pins the exact string from the incident, so a rename of the placeholder cannot hide the defect.

**The defect it catches.** A letter rendered from a template without the retained request's values substituted — the template and the decision never joined up.

---

## 4. Rule Coverage

### 4.1 Every business rule has a checkpoint (mentor Test rule 2)

| Rule | Checkpoints |
|------|-------------|
| **SR-01** | QA-030, QA-034, QA-039, QA-065, QA-066, QA-107, QA-108 |
| **SR-02** | QA-005, QA-006, QA-009, QA-019, QA-020, QA-056, QA-057, QA-217, QA-222, QA-252 |
| **SR-03** | QA-010, QA-011, QA-012, QA-013, QA-015, QA-049, QA-055, QA-069, QA-070, QA-071, QA-084, QA-097, QA-113, QA-125, QA-135, QA-140, QA-143, QA-209, QA-255 |
| **SR-04** | QA-014, QA-015, QA-016, QA-017, QA-018, QA-047, QA-048, QA-049, QA-114, QA-134, QA-135, QA-136, QA-137 |
| **SR-05** | QA-021, QA-022, QA-023, QA-024, QA-025, QA-056, QA-058, QA-059, QA-111, QA-112, QA-142, QA-143, QA-144, QA-145, QA-146, QA-173, QA-174, QA-175, QA-184, QA-185, QA-186, QA-253, QA-254, QA-256, QA-257, QA-258, QA-259 |
| **SR-06** | QA-026, QA-027, QA-028, QA-029 |
| **SR-07** | QA-051, QA-052, QA-053, QA-054, QA-055, QA-095, QA-096, QA-097, QA-098, QA-138, QA-139, QA-140, QA-141 |
| **SR-08** | QA-074, QA-083, QA-084, QA-085, QA-086, QA-087, QA-088, QA-089, QA-093, QA-094, QA-136, QA-141, QA-144, QA-149 |
| **SR-09** | QA-103, QA-105, QA-110, QA-120, QA-122, QA-127, QA-129, QA-147, QA-148, QA-152, QA-153, QA-155, QA-201, QA-202, QA-204, QA-220, QA-231 |
| **SR-10** | QA-076, QA-115, QA-118, QA-123, QA-124, QA-126, QA-130, QA-131, QA-132, QA-133, QA-168 |
| **SR-11** | QA-001, QA-002, QA-003, QA-004, QA-251 |
| **SR-12** | QA-028, QA-060, QA-077, QA-078, QA-091, QA-092, QA-093, QA-099, QA-101, QA-260 |
| **SR-13** | QA-072, QA-073, QA-075, QA-126, QA-133, QA-151, QA-207 |
| **SR-14** | QA-060, QA-068, QA-086, QA-110, QA-121, QA-128, QA-152, QA-153, QA-154, QA-155, QA-180, QA-181, QA-182, QA-197, QA-198, QA-199, QA-200, QA-201, QA-202, QA-212, QA-231 |
| **SR-15** | QA-003, QA-008, QA-035, QA-041, QA-064, QA-085, QA-106, QA-119, QA-127, QA-158, QA-188, QA-191, QA-192, QA-193, QA-194, QA-195, QA-196, QA-238, QA-261 |
| **SR-16** | QA-073, QA-082, QA-131, QA-181, QA-205, QA-206, QA-207, QA-208, QA-209, QA-210, QA-211, QA-212, QA-213, QA-221, QA-250 |
| **SR-17** | QA-232, QA-233, QA-234, QA-235, QA-236, QA-240, QA-241, QA-247, QA-248, QA-249, QA-250 |
| **SR-18** | QA-160, QA-161, QA-162, QA-163, QA-164, QA-165, QA-166, QA-167, QA-168, QA-184, QA-185, QA-186, QA-187 |
| **SR-19** | QA-156, QA-157, QA-158, QA-159, QA-167, QA-176, QA-177, QA-178, QA-179, QA-180, QA-181, QA-182, QA-183, QA-210, QA-213 |
| **SR-20** | QA-161, QA-162, QA-169, QA-170, QA-171, QA-172, QA-228, QA-229, QA-230, QA-231 |

**All 20 rules have at least one checkpoint.**

### 4.2 Every invariant has a checkpoint

| Invariant | Checkpoints |
|-----------|-------------|
| **INV-1** | QA-021, QA-022, QA-023, QA-034, QA-056, QA-058, QA-112, QA-145, QA-173, QA-175, QA-256, QA-258, QA-259 |
| **INV-2** | QA-005, QA-006, QA-009, QA-024, QA-069, QA-253, QA-254, QA-259 |
| **INV-3** | QA-014, QA-017, QA-018, QA-047, QA-114, QA-134, QA-135, QA-137, QA-143, QA-254, QA-255 |
| **INV-4** | QA-047, QA-051, QA-052, QA-053, QA-054, QA-095, QA-096, QA-097, QA-098, QA-138, QA-139, QA-140, QA-141 |
| **INV-5** | QA-147, QA-148, QA-149, QA-150, QA-151, QA-204 |
| **INV-5a** | QA-150, QA-234, QA-249 |
| **INV-6** | QA-076, QA-123, QA-124, QA-126 |
| **INV-7** | QA-072, QA-074, QA-075, QA-089, QA-094, QA-122, QA-129, QA-136, QA-141, QA-144, QA-149 |
| **INV-8** | QA-010, QA-011, QA-012, QA-013, QA-015, QA-025, QA-049, QA-055, QA-070, QA-071, QA-084, QA-097, QA-113, QA-125, QA-135, QA-140, QA-143, QA-209, QA-255 |
| **INV-9** | QA-077, QA-078, QA-087, QA-088, QA-089, QA-091, QA-092, QA-260 |
| **INV-10** | QA-132, QA-165, QA-166, QA-167, QA-168, QA-178, QA-187, QA-211 |

**All eleven invariants (INV-1…INV-10 + INV-5a) have at least one checkpoint.**

### 4.3 Every business-acceptance statement is demonstrable

| Statement | Checkpoints |
|-----------|-------------|
| **A-1** | QA-030, QA-031 |
| **A-2** | QA-103, QA-111, QA-115, QA-134, QA-138, QA-142, QA-147, QA-152, QA-153 |
| **A-3** | QA-123, QA-124, QA-126 |
| **A-4** | QA-013, QA-014, QA-017, QA-047, QA-134 |
| **A-5** | QA-051, QA-052, QA-095, QA-138, QA-139 |
| **A-6** | QA-083, QA-087, QA-088 |
| **A-7** | QA-160, QA-165, QA-169 |
| **A-8** | QA-197, QA-199, QA-201, QA-202 |
| **A-9** | QA-205, QA-208, QA-210 |
| **A-10** | *not a checkpoint — a property of this file's §3. The four incident checkpoints QA-030, QA-052, QA-047 and QA-165 each carry failing-then-passing evidence* |
| **A-11** | *not a checkpoint — a property of this file as a whole. §2 covers every criterion; §5 covers all 16 covered endpoints good-input and bad-input; §4.1 and §4.2 cover every rule and invariant; the UI flows are the mentor's browser tests in `e2e/`* |
| **A-12** | *not a checkpoint — a property of the deliverable set. The Definition of Done (D-P1-25)* |

---

## 5. Endpoint Coverage — Sixteen Of The Seventeen Endpoints, Good And Bad

Sixteen of the SRS's 17 endpoints — every one of the sixteen covered at Gate F — have at least one **good-input** and one **bad-input** checkpoint, and the checkpoint checks **both the status code and the body** (mentor Test rule 3; PRD M-8).

| # | Endpoint | Good-input checkpoint | Bad-input checkpoint(s) |
|---|----------|----------------------|------------------------|
| 1 | `POST /api/auth/login` | QA-188 | QA-189 (401), QA-190 (422), **QA-192a** (inactive account → 401, D-P1-41), **QA-261** (E-06-S1 AC-5 — inactive login 401, no token) |
| 2 | `GET /api/leave-types` | QA-002 | QA-003 (401) |
| 3 | `GET /api/leave-requests` | QA-063 | QA-064 (401) |
| 4 | `POST /api/leave-requests` | QA-040 (201) | QA-041 (401), QA-042 (422), QA-047 (409), QA-051 (409) |
| 5 | `GET /api/leave-requests/:id` | QA-067 | QA-068 (404) |
| 6 | `POST /api/leave-requests/preview` | QA-032 | QA-035 (401), QA-036 (422) |
| 7 | `POST /api/leave-requests/:id/cancel` | QA-083 | QA-085 (401), QA-086 (404), QA-087 (409) |
| 8 | `GET /api/balances` | QA-007 | QA-008 (401) |
| 9 | `GET /api/leave-requests/:id/letter` | QA-156 | QA-157 (404), QA-158 (401), QA-180 (404), QA-181 (404), QA-210 (404) |
| 10 | `GET /api/manager/leave-requests` | QA-104 | QA-105 (401), QA-106 (403) |
| 11 | `GET /api/manager/leave-requests/:id` | QA-109 | QA-110 (404) |
| 12 | `POST /api/manager/leave-requests/:id/approve` | QA-115 | QA-119 (401), QA-120 (403), QA-121 (404), QA-122 (409), QA-134 (409), QA-138 (409), QA-142 (refused), QA-147 (409) |
| 13 | `POST /api/manager/leave-requests/:id/reject` | QA-123 | QA-124 (422), QA-127 (401), QA-128 (404), QA-129 (409), QA-148 (409) |
| 14 | `GET /api/hr/leave-requests` | QA-205 | QA-208 (403 — no write route for the role) |
| 15 | `GET /api/hr/leave-requests/:id` | QA-207 | QA-208 (403 — no write route for the role), QA-210 (404 — the letter) |
| 16 | `GET /api/hr/balances` | QA-206 | QA-208 (403 — no write route for the role) |

**16 of the 17 SRS endpoints are covered, each with a good-input checkpoint and at least one bad-input checkpoint.**

**The seventeenth endpoint is not covered here.** `POST /api/auth/logout` was added to the SRS at Gate H on 2026-12-15 (Gate H item U-1, decision B). It is not covered by any Gate F story, acceptance criterion or QA checkpoint in this document. No logout checkpoint was created at Gate F, and none is created here; the endpoint's verification belongs to a later gate.

**Note on endpoints 14–16.** The HR officer's three endpoints have a read that succeeds and a write that is refused. Their bad-input case is the **write** the role must not have (QA-208), and their object-level bad input is the letter (QA-210). SRS §2.5 and SR-16 specify no other error path for a role that may only read.

---

## 6. The Inactive-Account Contract (D-P1-41, D-P1-42)

The plan's checklist line E.9 required the inactive-account behaviour to be checked. It is now **specified** — D-P1-41 and D-P1-42 — so it is covered by checkpoints rather than carried open.

| Checkpoint | Test name | Proves | Endpoint |
|------------|-----------|--------|----------|
| **QA-192a** | `qa_e06_s1_login_inactive_account_401` | **Every new login attempt for an inactive account is blocked with 401** (D-P1-41) | `POST /api/auth/login` |
| **QA-192b** | `qa_e06_s1_inactive_existing_token_still_works_until_expiry` | A token issued **before** deactivation stays effective until its normal expiry (D-P1-42) | `GET /api/leave-requests` |
| **QA-192c** | `qa_e06_s1_inactive_leave_actions_continue_under_the_same_role` | Leave-related actions continue while the token remains valid, **where the existing role already permits them** (D-P1-42) | `POST /api/leave-requests` |
| **QA-192d** | `qa_e06_s1_inactive_visibility_is_unchanged` | An inactive user remains visible in the manager's pending list and in decider information (D-P1-42) | `GET /api/manager/leave-requests` |
| **QA-192e** | `qa_e06_s1_inactive_user_letter_stays_owner_only` | Letters stay owner-only; deactivation widens no boundary (D-P1-42; SR-19, SR-16) | `GET /api/leave-requests/:id/letter` |

**QA-192** — `qa_e06_s2_employee_role_read_from_account` — already sits in the register at **§2.6** (E-06). It proves the role still comes from the account record for an inactive account, so deactivation grants no role (D-P1-42). It is **not repeated** here; this table adds only the five checkpoints the inactive-account contract needs beyond it.

**And `LeaveTemplate.is_active` is covered by the specified template-selection rule** — **QA-186** — `qa_e05_s8_chosen_template_is_active`. It is a **different field** on a **different entity** from `User.is_active`, and it is specified by SRS §3.6.

---

## 7. The Regression Suite

The mentor's rule 6: *"The QA checkpoints become the regression suite: one command runs every test, before each push. Every bug fixed gets a test that would have caught it."* (NFR-16)

| Aspect | How this file satisfies it |
|--------|---------------------------|
| **One command** | `make test` if a root Makefile has a test target, otherwise the stack's own command in each part's folder (NFR-18) |
| **Every criterion has a test** | 261 checkpoints for 261 criteria — §2 |
| **Every rule has a test named after it** | §4.1 — all 20 |
| **Every invariant has a test** | §4.2 — all 11 |
| **Every covered endpoint has good and bad** | §5 — 16 of the 17 SRS endpoints |
| **Every bug fixed gets a test** | Any bug found at Construction is added here as a new checkpoint before the fix is closed (NFR-16) |
| **The four incidents** | §3 — failing-then-passing evidence for each |

---

## 8. What This Document Does Not Do

| Not done here | Why | Where it goes |
|--------------|-----|---------------|
| The test **code** | Gate F produces documents, not code | **Construction** — after Gates A–H |
| CI configuration, Dockerfiles, compose files | Not in the mentor's document list for this stage | **Construction** |
| Estimates, sprint planning, story points | Not specified in any approved document | **Workflow Planning** — Gate G |
| The architecture diagram and the ERD | D-P1-37 keeps them in Application Design | **Application Design** — Gate H |
| A checkpoint for **A-10, A-11 or A-12** | They are properties of the test set and the deliverable set, not of a user outcome — writing one would be an invention | §4.3 states where each is verified |
| Any rule not already approved | Plan limit **L1** | — |

---

## 9. Next Step

**Gate F completion.** The four artefacts — `personas.md`, `epics.md`, `stories.md` and this file — plus their four Excel counterparts are the complete Gate F deliverable set. The completion message follows the workflow's mandated format, and **Gate G does not open until the user approves**.
