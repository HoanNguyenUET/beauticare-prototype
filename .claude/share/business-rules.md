# Business Rules

Agents must preserve these rules in every prompt. Không tự ý bỏ business rule because something feels too large for MVP. Only defer an item when the prompt explicitly says it is out of scope or the BA docs mark it as deferred.

## Platform Architecture

- Beauty Care is a SaaS platform for salon operations and customer beauty experiences.
- Business App and Customer/Client App share backend, data, domain rules, and APIs where appropriate.
- Routes are separated by app surface:
  - Business App: `/business`
  - Customer/Client App: `/client`
- Shared backend does not mean shared account table.
- Tenant/salon scoping must be explicit in data access and authorization.

## Identity And Accounts

- **2 Account Tables:** `BusinessAccount` and `CustomerAccount` are two separate tables in the same shared database.
- Business and customer emails may overlap because accounts are separate.
- Do not create or imply a shared `PlatformAccount`.
- `BusinessAccount` covers Owner email login and staff username login.
- `CustomerAccount` uses email as the customer identity.
- A customer can also be staff at a salon, but that does not merge account tables.

## Business App Roles

Use exactly these roles:

- `OWNER`
- `MANAGER`
- `RECEPTIONIST`
- `TECHNICIAN`
- `ACCOUNTANT`

Role behavior must follow `/home/howl/beauticare/docs/requirements/ba-auth-matrix.md`.

## Login And Staff Lifecycle

- Owner login uses email.
- Staff login uses username and password.
- Staff username format is `[SalonCode]_[ten]`, for example `LN001_tuan`.
- Salon code is fixed and generated when the salon registers.
- Staff phone is required for all staff.
- Staff account lifecycle is `CREATED -> ACTIVE -> LOCKED`.
- `CREATED -> ACTIVE` happens after first login and password change.
- `LOCKED` is offboarding; data is retained and login is blocked.
- Reactivation unlocks and forces password reset/change.
- Password reset uses one-time QR token with text fallback when in scope.

## Payment

- MVP payment is manual recording only.
- Supported MVP methods are cash and bank transfer.
- Zero fee.
- App stores method and amount; real payment happens outside the app.
- Store all money as integer USD cent.
- Do not use floating point for money in schema, API contracts, domain logic, or UI calculations.
- Keep revenue, discount, commission, tip, salary, invoice, and payout concepts separate.

## Booking And Snapshot Rules

- Confirm availability atomically at booking confirmation.
- Check salon open hours, service availability at location, technician skill, technician shift, free slot, and service duration.
- Keep appointment snapshots for service name, duration, price, technician, location, time, and reference images when applicable.
- Do not mutate historical snapshots to match later catalog changes.

## Customer And CRM Rules

- Customer profile and Business staff profile are separate concepts.
- Customer App payment view displays invoices/history; real payment remains at the counter.
- Beauty Journal belongs to the customer.
- A salon only sees the customer's history relevant to that salon unless docs say otherwise.

## Scope Preservation Checklist

Before final response for any implementation prompt, check:

- Did the change preserve **2 Account Tables**?
- Did it keep email overlap possible between account tables?
- Did it avoid introducing `PlatformAccount`?
- Did it preserve all five Business App roles?
- Did it keep staff phone required where staff data is touched?
- Did it preserve `CREATED -> ACTIVE -> LOCKED` if staff lifecycle is touched?
- Did it keep `/business` and `/client` route separation?
- Did it keep MVP payment manual cash/bank transfer with zero fee?
- Did it store money as integer USD cent?
- Did it follow the BA docs instead of silently cutting business rules?
