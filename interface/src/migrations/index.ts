import * as migration_20261222_181549_init from './20261222_181549_init';

export const migrations = [
  {
    up: migration_20261222_181549_init.up,
    down: migration_20261222_181549_init.down,
    name: '20261222_181549_init'
  },
];
