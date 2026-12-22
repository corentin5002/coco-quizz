import * as migration_20261222_181549_init from './20261222_181549_init';
import * as migration_20261222_190845_answer_images_and_host_timer from './20261222_190845_answer_images_and_host_timer';

export const migrations = [
  {
    up: migration_20261222_181549_init.up,
    down: migration_20261222_181549_init.down,
    name: '20261222_181549_init',
  },
  {
    up: migration_20261222_190845_answer_images_and_host_timer.up,
    down: migration_20261222_190845_answer_images_and_host_timer.down,
    name: '20261222_190845_answer_images_and_host_timer'
  },
];
