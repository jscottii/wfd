-- Keep the barcode on pantry items you scanned, so WFD can look the product up again later
-- (package size, brand) and spot a re-scan of something you already have.
alter table public.pantry add column if not exists barcode text;
create index if not exists pantry_barcode_idx on public.pantry (household_id, barcode) where barcode is not null;
