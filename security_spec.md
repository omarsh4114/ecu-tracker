# Security Specification: ECU Academic Tracker

## Data Invariants
1. **User Role Integrity**: A user's role (`admin`, `ta`, `student`) can only be set during creation or by an administrator.
2. **Student Record Ownership**: A student record (`students/{id}`) can only be associated with one authenticated user (`uid`). Once linked, it cannot be transferred.
3. **Grade Integrity**: Only admins and TAs assigned to a student's group can modify grades (`subjects` field).
4. **Audit Liability**: Every grade modification must be accompanied by an `auditLogs` entry.
5. **PII Protection**: User email and name should only be visible to the user themselves, admins, and relevant TAs.
6. **Immutable Fields**: `createdAt`, `uid` (once set in students), and `role` (for non-admins) are immutable.
7. **Identity Hardening**: Document IDs must be valid strings and not excessively large.

## The "Dirty Dozen" Payloads (Red Team Test Cases)

1. **Self-Promotion**: Authenticated student tries to update their own role in `users/{uid}` to `admin`.
2. **Student Grade Hijack**: Authenticated student tries to update their own `subjects` in `students/{id}` to give themselves an 'A'.
3. **TA Scope Creep**: Authenticated TA tries to update grades for a student NOT in their `selectedGroups`.
4. **Resource Poisoning (ID)**: Attacker tries to create a document with a 2MB string as the ID.
5. **PII Snooping**: Authenticated student tries to `get()` another student's profile directly.
6. **Shadow Field Injection**: TA tries to add an `isAdmin: true` field to a student record.
7. **Bypass Audit**: TA updates a grade without creating an audit log (tested via `existsAfter`).
8. **Unauthenticated Visit Write**: Unauthenticated user tries to inject malicious scripts into the `visits` collection.
9. **Ban Bypass**: A banned user tries to read the `banned_users` list to find other banned peers.
10. **Bulletin Vandalism**: Authenticated student tries to delete a public announcement in `bulletins`.
11. **Identity Spoofing**: User A tries to create/update `users/{userB_uid}`.
12. **Status Shortcut**: Student tries to set their own status to `approved` without admin verification.

## Test Runner (Logic Verification)
A `firestore.rules.test.ts` file will be created to automate these tests using the Firebase Emulator / Unit Testing library.
