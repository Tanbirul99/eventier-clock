-- Database-level guarantees for ticket booking (Phase 4).
--
-- The booking service already increments "ticketsSold" with a conditional
-- UPDATE inside a transaction. These CHECK constraints are a last line of
-- defence: any write that would oversell an event or store an inconsistent
-- booking is rejected by PostgreSQL itself, whatever code path it comes from.
-- Prisma does not model CHECK constraints, so schema.prisma is unchanged.

-- Events: never sell more tickets than the capacity, never go negative.
ALTER TABLE "events"
  ADD CONSTRAINT "events_capacity_positive" CHECK ("capacity" > 0),
  ADD CONSTRAINT "events_price_not_negative" CHECK ("priceCents" >= 0),
  ADD CONSTRAINT "events_tickets_sold_within_capacity"
    CHECK ("ticketsSold" >= 0 AND "ticketsSold" <= "capacity");

-- Bookings: at least one ticket, and the total always matches the unit price.
ALTER TABLE "bookings"
  ADD CONSTRAINT "bookings_quantity_positive" CHECK ("quantity" > 0),
  ADD CONSTRAINT "bookings_unit_price_not_negative" CHECK ("unitPriceCents" >= 0),
  ADD CONSTRAINT "bookings_total_matches"
    CHECK ("totalPriceCents" = "unitPriceCents" * "quantity");
