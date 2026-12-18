# ScholarEase post-extraction autofill and renewal plan

Proposed scope for the signed-in scholarship workspace. The guest finder and official submission process stay unchanged.

## Student experience

1. Upload a document once. Review extracted values beside the original, with the source row highlighted when available.
2. Show a short summary of new, matching, conflicting and missing fields. Put conflicts first. Allow one confirmation for correct suggestions and individual corrections for everything else.
3. Show where changes will go before saving. For example, annual income updates the student profile and eligible application fields. The RD number and dates belong to the certificate and only fill forms requesting that certificate.
4. Confirm and save once. Return to the selected scholarship with an updated checklist, a summary of changed fields and a link to any drafts needing review.
5. Show certificate validity in My files, Overview and Alerts. A renewal action opens the correct upload type. Keep the existing verified certificate active until the replacement is confirmed.

## Autofill contract

| Situation | Behaviour |
|---|---|
| Empty destination | Suggest the extracted value. Apply it after the student confirms. |
| Same value after normalization | Keep the current value and record supporting evidence without prompting again. |
| Different profile or questionnaire value | Show both values and sources. Require Keep or Replace. Never silently change the saved profile. |
| Empty or uncertain result | Preserve existing values. Ask only for missing required information. |
| Manually edited application field | Keep the edit. Offer the newly confirmed value with a one-field restore action. |
| Renewed, deleted or expired source | Flag affected drafts and checklist items. Do not treat old data as valid supporting evidence. |
| Re-extraction | Compare staged suggestions with the saved document. Cancelling changes nothing. |

Keep SSLC, PUC and previous-year marks separate. Keep identity and account numbers masked. Map certificate metadata by document type and field rather than putting a single RD number or expiry on the entire profile. Reuse one combined certificate for income and caste where applicable.

## Expiry and reminders

Reuse each encrypted document's issued and expires fields. Store the expiry basis (printed, calculated or entered by the student), confirmation time and document version. Distinguish unknown expiry from no expiry. Preserve existing records without inventing dates. Dates that were never confirmed require review.

- Prefer the date printed on the certificate. Keep a supported calculation editable and identify it as a suggestion. Never calculate from upload time. Reject dates before issue.
- For combined documents, distinguish time-limited income evidence from caste evidence with no scheduled expiry. A scholarship can still require a more recent issue date.
- Use India local dates. Treat expiry as the last valid day. Start the reminder one calendar month earlier, using the previous month's last day if necessary. For example, 31 March 2027 maps to 28 February 2027.
- Before the reminder date show Valid. From that date show Expiring soon and days remaining. On the final day show Expires today. The next day show Expired and mark affected proof for renewal.
- Show one current alert per certificate version and expiry, including when one document serves multiple scholarships. Keep it visible until renewal or deletion. Replace the old alert when the confirmed date changes. Keep unrelated scholarship deadline alerts unchanged.
- In-app reminders appear at sign-in, on return to the tab and across an India-time date change. Refresh status without discarding unsaved edits. If the student misses the reminder window, show the current status on their next visit.
- Optional email or push delivery while signed out needs a separate opt-in, verified destination, scheduler and duplicate protection. Keep personal details and document numbers out of notifications.

Example alert for the current demo

> Your income and caste certificate expires on 16 December 2031. Review the scholarships that use it or upload a renewed certificate.

First display on 16 November 2031. Actions include View certificate, Affected scholarships and Upload renewal.

## Implementation order

| Phase | Work | Completion check |
|---|---|---|
| 1. Protect existing data | Add regression tests for verification, replacement, deletion, manual drafts and combined certificates. Extend backward-compatible migration in backend/scholar_rules.py. | Existing accounts, saved dates and drafts still load. |
| 2. Preview and confirm | Share field mapping between backend/scholar_api.py, backend/scholar_rules.py and the Profile and Awards components. Track edited draft fields separately from linked fields. Use the existing revision check for each save. | Confirming fills matching fields once. Stale or cancelled requests change nothing. |
| 3. Validity and reminders | Centralize calendar calculations in backend/scholar_rules.py. Have backend/scholar_snapshot.py return structured reminders with document reference, status, date, days remaining and affected awards. Replace the old expiry string to prevent duplicate alerts. | Only confirmed, expiring evidence produces reminders. All three screens agree. |
| 4. Renewal workflow | Stage replacement files separately from active files. Promote a confirmed replacement and update its field sources in one transaction. Add actions in Documents, Overview and ScholarEase. | Failed or cancelled uploads leave existing proof intact. Successful renewal clears obsolete alerts and rechecks drafts. |
| 5. Release checks | Run pytest, Vitest, Playwright and the production build. Use synthetic documents and a fixed test clock. | Test the complete workflow on desktop and mobile, including logout and return. |

## Acceptance tests

- Verify a combined certificate, reopen the account and confirm the RD number, expiry and application mapping persist.
- Correct an OCR date, repeat extraction and cancel. The confirmed date and reminder stay unchanged.
- Test the day before the reminder, first reminder day, expiry day and following day. Include January rollover and leap and non-leap February.
- Check that an unconfirmed OCR date, undated marks card or permanent caste record generates no expiry alarm.
- Confirm a renewal used by two awards. Expect one reminder before renewal, none for the old version afterward, and no overwritten manual edits.
- Confirm a different student cannot access another account's alerts or renewal files.

## Decisions for review

Proposed defaults are a single confirmation after each upload, automatic filling of linked fields across applicable drafts, a calendar-month reminder and in-app delivery. External reminders and an additional final-week notification are separate options.