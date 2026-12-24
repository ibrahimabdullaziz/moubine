import * as migration_20261223_184525_initial from './20261223_184525_initial';
import * as migration_20261223_211610_roles_media_settings from './20261223_211610_roles_media_settings';

export const migrations = [
  {
    up: migration_20261223_184525_initial.up,
    down: migration_20261223_184525_initial.down,
    name: '20261223_184525_initial',
  },
  {
    up: migration_20261223_211610_roles_media_settings.up,
    down: migration_20261223_211610_roles_media_settings.down,
    name: '20261223_211610_roles_media_settings'
  },
];
