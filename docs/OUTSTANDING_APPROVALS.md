# Outstanding Approvals & Missing Authoritative Inputs

Before launching MEGALEIO 2027 to the public, **St. John College of Engineering and Management, Palghar** must supply and approve the following items. None of these have been invented in the codebase.

## Source Files Not Found in Workspace
- The **uploaded event poster image** and **"Megaleio 2027 Website Plan"** document referenced in the brief were not present inside `s:\megaleio`. This implementation uses every authoritative fact supplied directly in the prompt text. Please place approved logos, poster artwork, and banner media into the system once ready.

## Event & Coordinator Confirmations
1. **Mrs. Vishakha Rane's phone number:** Supplied verbatim as `970371605` (9 digits). Please verify whether a digit is missing before public launch.
2. **All poster coordinator contacts** (`Sharvil Patil`, `Aleena Joji`, `Meet Rao`, `Mr. Swapnil Malipatil`, `Mrs. Vishakha Rane`): Currently flagged `is_confirmed=False` in the database and visibly labeled "Pending confirmation" on `/contact`.
3. **MEGAHACK 7.0 details:** Duration, tracks rules (`Software | Hardware`), registration link/flow, judging format, and whether it should have its own separate registration record.
4. **Per-event configuration** (editable directly via `/admin/events` without code edits):
   - Descriptions, rules, eligibility criteria, and rulebook PDFs
   - Participation mode (`individual` / `team` / `either`) and min/max team sizes
   - Registration fees (INR) and whether online payment is required
   - Prize amounts and distribution details
   - Registration capacity and opening/closing timestamps (`Asia/Kolkata`)
   - Official event start time (`EVENT_START_TIME`) to switch the countdown from date-only to timed
   - Individual competition venues, campus directions, and published schedule entries
   - Official category assignments beyond the poster grouping (`Powerlifting & Arm Wrestling`)

## Institutional & Operational Approvals
5. **Payment gateway:** Provider selection, merchant credentials, settlement account, webhook secret, GST/receipt requirements, and refund policy. (`PAYMENT_PROVIDER=none` by default; `sandbox` is blocked in production.)
6. **QR ticketing policy:** Whether QR entry passes should be enabled (`TICKETS_ENABLED=true`) and scanner device staffing.
7. **Email delivery:** Institutional SMTP/transactional email credentials, sender address, and DNS SPF/DKIM/DMARC records.
8. **Official contact email, campus map/directions, and social media accounts.**
9. **Sponsors, tiers, logos, and approved gallery photographs** (uploaded via `/admin`).
10. **Legal policies:** Privacy Notice wording, data retention period, deletion request process, Terms & Registration Policies, accommodation/food arrangements, and certificate eligibility policies.
11. **PostgreSQL 18 credentials:** Local PostgreSQL 18 Windows service is running, but app DB credentials were not provided; local development defaults safely to SQLite (`backend/instance/megaleio_dev.db`).
