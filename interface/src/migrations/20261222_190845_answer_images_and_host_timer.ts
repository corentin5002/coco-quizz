import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   UPDATE "playlists" SET "timer_seconds" = 60 WHERE "timer_seconds" IS NULL;
  ALTER TABLE "playlists" ALTER COLUMN "timer_seconds" SET NOT NULL;
  ALTER TABLE "questions_answers" ADD COLUMN "image_id" integer;
  ALTER TABLE "questions_answers" ADD CONSTRAINT "questions_answers_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "questions_answers_image_idx" ON "questions_answers" USING btree ("image_id");
  ALTER TABLE "playlists" DROP COLUMN "is_timed";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "questions_answers" DROP CONSTRAINT "questions_answers_image_id_media_id_fk";
  
  DROP INDEX "questions_answers_image_idx";
  ALTER TABLE "playlists" ALTER COLUMN "timer_seconds" DROP NOT NULL;
  ALTER TABLE "playlists" ADD COLUMN "is_timed" boolean DEFAULT false;
  ALTER TABLE "questions_answers" DROP COLUMN "image_id";`)
}
