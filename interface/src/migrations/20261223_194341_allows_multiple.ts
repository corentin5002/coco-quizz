import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "questions" ADD COLUMN "allows_multiple" boolean DEFAULT false;
  -- Until now, several right answers meant several picks.
  UPDATE "questions" SET "allows_multiple" = true WHERE "question_type" = 'quiz' AND "id" IN (
    SELECT "_parent_id" FROM "questions_answers" WHERE "is_correct" GROUP BY "_parent_id" HAVING count(*) > 1
  );`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "questions" DROP COLUMN "allows_multiple";`)
}
