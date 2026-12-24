import * as migration_20261223_184525_initial from './20261223_184525_initial';
import * as migration_20261223_211610_roles_media_settings from './20261223_211610_roles_media_settings';
import * as migration_20261224_220842_content_schema from './20261224_220842_content_schema';
import * as migration_20261224_221500_letters from './20261224_221500_letters';

export const migrations = [
  {
    up: migration_20261223_184525_initial.up,
    down: migration_20261223_184525_initial.down,
    name: '20261223_184525_initial',
  },
  {
    up: migration_20261223_211610_roles_media_settings.up,
    down: migration_20261223_211610_roles_media_settings.down,
    name: '20261223_211610_roles_media_settings',
  },
  {
    up: migration_20261224_220842_content_schema.up,
    down: migration_20261224_220842_content_schema.down,
    name: '20261224_220842_content_schema',
  },
  {
    up: migration_20261224_221500_letters.up,
    down: migration_20261224_221500_letters.down,
    name: '20261224_221500_letters',
  },
];
