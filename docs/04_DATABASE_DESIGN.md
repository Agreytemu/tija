# 04 - Database Design

All tenant-owned records include `businessId`. Money and quantities use `Decimal`; timestamps are stored in UTC and displayed in `Africa/Dar_es_Salaam`.
Sale items retain selling-price and buying-cost snapshots. Completed sales are corrected with reversals or returns rather than silent deletion.
Foreign keys and database constraints protect inventory, sales and payment integrity.
