import path from 'path';
import {
  IS_DEVELOPMENT,
  IS_TEST,
  SERVER_VERSION,
  SHARKORD_MEDIASOUP_BIN_NAME
} from '../utils/env';
import { getAppDataPath } from '../utils/fs';

const getDataPath = (): string => {
  if (IS_TEST) {
    return path.resolve(process.cwd(), './data-test');
  }

  const INJECTED_DATA_PATH = process.env.SHARKORD_DATA_PATH;

  if (INJECTED_DATA_PATH) {
    return path.resolve(INJECTED_DATA_PATH);
  }

  if (IS_DEVELOPMENT) {
    return path.resolve(process.cwd(), './data');
  }

  return path.join(getAppDataPath(), 'sharkord');
};

const getMediasoupBinaryPath = (): string | undefined => {
  if (IS_DEVELOPMENT) {
    return undefined;
  }

  return path.join(
    getDataPath(),
    'mediasoup',
    SHARKORD_MEDIASOUP_BIN_NAME || 'mediasoup-worker'
  );
};

const DATA_PATH = getDataPath();
const MEDIASOUP_BINARY_PATH = getMediasoupBinaryPath();
const DB_PATH = path.join(DATA_PATH, 'db.sqlite');
const BACKUPS_PATH = path.join(DATA_PATH, 'backups');
const LOGS_PATH = path.join(DATA_PATH, 'logs');
const PUBLIC_PATH = path.join(DATA_PATH, 'public');
const COSMETICS_PATH = path.join(PUBLIC_PATH, 'cosmetics');
const COSMETICS_AVATARS_PATH = path.join(COSMETICS_PATH, 'avatars');
const COSMETICS_EFFECTS_PATH = path.join(COSMETICS_PATH, 'effects');
const COSMETICS_NAMEPLATES_PATH = path.join(COSMETICS_PATH, 'nameplates');
const COSMETICS_BADGES_PATH = path.join(COSMETICS_PATH, 'badges');
const TMP_PATH = path.join(DATA_PATH, 'tmp');
const UPLOADS_PATH = path.join(DATA_PATH, 'uploads');
const INTERFACE_PATH = path.resolve(DATA_PATH, 'interface', SERVER_VERSION);
const DRIZZLE_PATH = path.resolve(DATA_PATH, 'drizzle');
const MEDIASOUP_PATH = path.resolve(DATA_PATH, 'mediasoup');
const CONFIG_INI_PATH = path.resolve(DATA_PATH, 'config.ini');
const PLUGINS_PATH = path.join(DATA_PATH, 'plugins');
const PLUGINS_DATA_PATH = path.join(DATA_PATH, 'plugin-data');
const SRC_MIGRATIONS_PATH = path.join(process.cwd(), 'src', 'db', 'migrations');

export {
  BACKUPS_PATH,
  CONFIG_INI_PATH,
  COSMETICS_AVATARS_PATH,
  COSMETICS_BADGES_PATH,
  COSMETICS_EFFECTS_PATH,
  COSMETICS_NAMEPLATES_PATH,
  COSMETICS_PATH,
  DATA_PATH,
  DB_PATH,
  DRIZZLE_PATH,
  INTERFACE_PATH,
  LOGS_PATH,
  MEDIASOUP_BINARY_PATH,
  MEDIASOUP_PATH,
  PLUGINS_DATA_PATH,
  PLUGINS_PATH,
  PUBLIC_PATH,
  SRC_MIGRATIONS_PATH,
  TMP_PATH,
  UPLOADS_PATH
};
