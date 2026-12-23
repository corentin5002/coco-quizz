import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Written by hand: the existing texts are converted, one paragraph per line.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE FUNCTION pg_temp.to_editor(value text) RETURNS jsonb LANGUAGE sql AS $$
    SELECT jsonb_build_object('root', jsonb_build_object(
      'type', 'root', 'version', 1, 'direction', NULL, 'format', '', 'indent', 0,
      'children', jsonb_agg(jsonb_build_object(
        'type', 'paragraph', 'version', 1, 'direction', NULL, 'format', '', 'indent', 0,
        'textFormat', 0, 'textStyle', '',
        'children', CASE WHEN line = '' THEN '[]'::jsonb ELSE jsonb_build_array(jsonb_build_object(
          'type', 'text', 'version', 1, 'text', line, 'format', 0,
          'mode', 'normal', 'style', '', 'detail', 0
        )) END
      ) ORDER BY position)
    ))
    FROM string_to_table(replace(value, chr(13), ''), chr(10)) WITH ORDINALITY AS lines(line, position)
  $$;
  ALTER TABLE "questions" ADD COLUMN "title" varchar;
  UPDATE "questions" SET "title" = trim(regexp_replace("prompt", '[[:space:]]+', ' ', 'g'));
  ALTER TABLE "questions_answers" ALTER COLUMN "label" SET DATA TYPE jsonb USING pg_temp.to_editor("label");
  ALTER TABLE "questions" ALTER COLUMN "prompt" SET DATA TYPE jsonb USING pg_temp.to_editor("prompt");
  ALTER TABLE "questions" ALTER COLUMN "answer_description" SET DATA TYPE jsonb
    USING CASE WHEN trim("answer_description") <> '' THEN pg_temp.to_editor("answer_description") END;
  DROP FUNCTION pg_temp.to_editor(text);`)
}

// Loses bold and italic.
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  CREATE FUNCTION pg_temp.to_text(value jsonb) RETURNS text LANGUAGE sql AS $$
    SELECT coalesce(string_agg(coalesce((
      SELECT string_agg(
        CASE WHEN node->>'type' = 'linebreak' THEN chr(10) ELSE coalesce(node->>'text', '') END,
        '' ORDER BY node_position
      )
      FROM jsonb_array_elements(paragraph->'children') WITH ORDINALITY AS nodes(node, node_position)
    ), ''), chr(10) ORDER BY position), '')
    FROM jsonb_array_elements(value->'root'->'children') WITH ORDINALITY AS paragraphs(paragraph, position)
  $$;
  ALTER TABLE "questions_answers" ALTER COLUMN "label" SET DATA TYPE varchar USING pg_temp.to_text("label");
  ALTER TABLE "questions" ALTER COLUMN "prompt" SET DATA TYPE varchar USING pg_temp.to_text("prompt");
  ALTER TABLE "questions" ALTER COLUMN "answer_description" SET DATA TYPE varchar
    USING CASE WHEN "answer_description" IS NOT NULL THEN pg_temp.to_text("answer_description") END;
  ALTER TABLE "questions" DROP COLUMN "title";
  DROP FUNCTION pg_temp.to_text(jsonb);`)
}
