# Use "Reservation" as the core domain term

The system uses "Reservation" (not "Booking") as the canonical term for reserving a room. The database table is named `reservations`.

We chose "Reservation" because this is an institutional/educational context where reservations are formal, pre-approved requests — not instant bookings like in hospitality. The DB schema was originally `bookings`, but we renamed it before writing any code to keep the domain model and schema aligned.

Alternatives considered: keeping `bookings` in the DB and using `Reservation` only in domain language. Rejected because a mismatched glossary and schema causes confusion for every developer who touches the project.
