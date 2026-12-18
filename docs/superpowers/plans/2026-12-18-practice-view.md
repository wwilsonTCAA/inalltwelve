# Teachers see their students' practice: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Admin "View as", admin-assigned teacher/student links, practice recorded for logged-in students, and a teacher page summarizing each student's practice.

**Architecture:** Plain PHP pages on the existing `app/bootstrap.php` helpers; two new MySQL tables created on first use; one watch-only block in `chord-map/app.html` posting a heartbeat to `api/practice.php`.

**Tech Stack:** PHP 8, MySQL/MariaDB (PDO), vanilla JS. No build step.

**Spec:** `docs/superpowers/specs/2026-12-18-practice-view-design.md`

## Global Constraints

- Nothing from this feature goes to Google Analytics; never record typed or spoken words.
- Record only for a real, approved, logged-in student; never for anonymous visitors, teachers, admins, or while viewing as.
- While viewing as someone, every POST except `/view-as.php` and `/logout.php` is refused (403).
- Heartbeat: every 30 s, seconds capped at 60 per note; active = tab visible and input in last 90 s, or follow/band playing.
- Range on teacher page: since `last_lesson` if set, else last 7 days; switches 7/14/30 days.
- Bump `?v=` only on assets that change; `php -l` every PHP file before pushing.

## Review Focus

1. Admin viewing as a student presses Billing or Log out: billing refused, logout ends view-as and logs out.
2. A teacher requests `/students.php?id=` of a student not linked to them: "not your student", no data.
3. A student never practiced: friendly empty state, no PHP warnings.
4. Heartbeat from a logged-out or teacher session, or seconds=9999: ignored / capped.
5. Map left open in a background tab for an hour: records nothing.

---

### Task 1: View as (bootstrap, view-as.php, banner)

**Files:** Modify `app/bootstrap.php`, `chord-map/index.php`, `logout.php`, `admin/accounts.php`; Create `view-as.php`.

**Interfaces — Produces:** `real_user(): ?array` (the logged-in person), `viewing_as(): ?array` (the viewed user or null), `current_user()` returns the viewed user while `real_user()` is admin. `view_bar(): string` HTML bar.

- [ ] Smoke test (curl against local `php -S`): as admin, POST `/view-as.php uid=<student>` → `/account.php` shows student's name and "Viewing as"; POST `/billing.php` → 403; POST `/view-as.php stop=1` → admin again.
- [ ] Implement; "View as" button per approved row on `/admin/accounts.php`.
- [ ] `php -l`, smoke passes, commit.

### Task 2: Teacher/student links (admin/teachers.php)

**Files:** Modify `app/bootstrap.php` (`teacher_students_table()`, `students_of(int $teacher_id): array`, `is_my_student(array $teacher, int $student_id): bool`), `admin/index.php`, `app/schema.sql`; Create `admin/teachers.php`.

- [ ] Smoke: admin adds student S to teacher T; list shows S under T; remove works; adding a non-student is refused.
- [ ] Implement, lint, commit.

### Task 3: Record practice (api/practice.php + map block)

**Files:** Create `api/practice.php`; Modify `app/bootstrap.php` (`practice_table()`), `app/schema.sql`, `chord-map/index.php` (inject `window.IA12_PRACTICE=1` for real students), `chord-map/app.html` (block before `window.__caged`).

- [ ] Smoke: POST as student `{s:30,sec:'Songs',song:'All of Me',key:'F',bpm:120,play:1,inst:'guitar',focus:'C major'}` → row stored; as teacher → 204 nothing stored; `s=9999` → stored 60.
- [ ] Browser check (Playwright, local): student opens map, clicks, waits 31 s → one row; hidden tab → none.
- [ ] Implement, lint, commit.

### Task 4: Teacher page and student self-view

**Files:** Create `students.php`, `practice.php`; Modify `app/bootstrap.php` (`practice_summary(int $uid, string $from, string $to): array`, `practice_report(array $student, array $sum, ...)` renderer), `account.php` (links), `privacy.php`, `docs/INSTRUCTOR-PLAN.md`, `docs/SETUP.md`.

- [ ] Smoke with seeded beats: teacher list shows S with minutes; detail shows days, songs (key, top bpm, minutes), map work, sections; unlinked student → refused; empty student → empty state; setting last lesson changes range.
- [ ] Screenshots light/dark for Will. Lint, commit, PR.
