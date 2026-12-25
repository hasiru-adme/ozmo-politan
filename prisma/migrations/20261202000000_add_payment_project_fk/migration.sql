-- Payment.projectId was a plain column with no foreign key. Add one (RESTRICT):
-- a project that has payment history can never be deleted by accident.

-- Safety check: fail with a clear message instead of a cryptic FK error if old rows are orphaned.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "Payment" p
    LEFT JOIN "Project" pr ON pr."id" = p."projectId"
    WHERE pr."id" IS NULL
  ) THEN
    RAISE EXCEPTION 'Payment rows reference projects that no longer exist. Fix or remove those rows, then re-run this migration.';
  END IF;
END $$;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
