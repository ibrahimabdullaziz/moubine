import * as migration_20261223_184525_initial from './20261223_184525_initial'

export const migrations = [
  {
    up: migration_20261223_184525_initial.up,
    down: migration_20261223_184525_initial.down,
    name: '20261223_184525_initial',
  },
]
