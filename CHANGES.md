# Changes Applied

## 1. Dashboard page — Revenue vs Cost chart + sidebar Upcoming Calls
- Stat cards now show subtitle text (e.g. "last 7 days", "total closed") matching the reference
- New **Revenue vs Cost** area chart (green = revenue, red = cost) reacts to the date filter
- **Upcoming Calls Today** moved to a sidebar card on the right (2-column layout)
- Quick Action cards now show colored icon circles (purple/green/amber)

## 2. Leads page — full redesign
- Search input with embedded magnifier icon + circular refresh button
- Filter chips on the right: status select, "+ Joined Date", "+ Revenue", "Total: N"
- New table layout: checkbox · Name · Email (with copy-to-clipboard icon) · Phone · Source pill · Status pill · Revenue (green) · Added
- Hover state on rows
- Email copy button copies the address without opening the lead modal

## 3. Customizable services per user
- New **Settings** entry in the sidebar (under Management)
- Settings → "Services" card lets users add or remove any service that appears in the Book Appointment dropdown
- Add via input + Enter or "+ Add Service" button; remove with the × on each chip
- "Reset to defaults" button restores the original 7 PPF/ceramic services
- Services are stored per-user in `profiles.services` (jsonb). Falls back to `localStorage` automatically if the column hasn't been added to the DB yet, so the app keeps working before migration.
- When a super_admin views a client, the services list shown is the *client's* list (and editing edits the client's list, not the admin's).

## 4. Edit Appointment modal — Revenue, Reopen, Go Back
- When status is set to **Completed**, a Revenue field appears so users can record the dollar amount right there
- When status is anything other than booked, a **↺ Reopen** button appears to flip it back to booked
- Whenever the user changes status (via either the quick-action buttons or the Status dropdown), a **← Go Back (Previous Status)** button appears so they can undo an accidental tap before saving
- Both the Status dropdown and the quick-action buttons feed the "go back" memory, so the safety net works regardless of how status was changed

## Database migration
The `supabase/schema.sql` is idempotent — re-run it on your existing database. It adds two columns:
- `profiles.services` jsonb (default = the original 7 services)
- `appointments.revenue` numeric(10,2) default 0

Both `add column if not exists`, so safe on production data. If you skip this migration the services feature will silently fall back to browser localStorage; the appointment Revenue field will still work in the UI but won't persist to the DB.
