import * as migration_20261222_181549_init from './20261222_181549_init';
import * as migration_20261222_190845_answer_images_and_host_timer from './20261222_190845_answer_images_and_host_timer';
import * as migration_20261223_185935_answer_description from './20261223_185935_answer_description';
import * as migration_20261223_192946_rich_text from './20261223_192946_rich_text';
import * as migration_20261223_194341_allows_multiple from './20261223_194341_allows_multiple';

export const migrations = [
  {
    up: migration_20261222_181549_init.up,
    down: migration_20261222_181549_init.down,
    name: '20261222_181549_init',
  },
  {
    up: migration_20261222_190845_answer_images_and_host_timer.up,
    down: migration_20261222_190845_answer_images_and_host_timer.down,
    name: '20261222_190845_answer_images_and_host_timer',
  },
  {
    up: migration_20261223_185935_answer_description.up,
    down: migration_20261223_185935_answer_description.down,
    name: '20261223_185935_answer_description',
  },
  {
    up: migration_20261223_192946_rich_text.up,
    down: migration_20261223_192946_rich_text.down,
    name: '20261223_192946_rich_text',
  },
  {
    up: migration_20261223_194341_allows_multiple.up,
    down: migration_20261223_194341_allows_multiple.down,
    name: '20261223_194341_allows_multiple'
  },
];
