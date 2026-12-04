import { eq } from 'drizzle-orm';
import { db } from '..';
import {
  clampInt,
  DEFAULT_APPEARANCE_PREFS,
  EMPTY_USER_COSMETICS,
  isAppIconStyle,
  isPresenceStatus,
  isUiColorTheme,
  isUiThemeMode,
  isValidHexColor,
  MAX_AVATAR_ZOOM,
  MAX_CUSTOM_STATUS_EMOJI_LENGTH,
  MAX_CUSTOM_STATUS_LENGTH,
  MAX_EQUIPPED_BADGES,
  MIN_AVATAR_ZOOM,
  normalizeAppearancePrefs,
  type TUserCosmetics
} from '../../helpers/cosmetics';
import { userCosmetics } from '../schema';

const normalizeOptionalString = (
  value: string | null | undefined,
  maxLength: number
): string | null => {
  if (typeof value !== 'string') return null;

  const trimmed = value.trim();

  if (!trimmed) return null;

  return trimmed.slice(0, maxLength);
};

const normalizeOptionalColor = (
  value: string | null | undefined
): string | null => {
  if (typeof value !== 'string') return null;

  const trimmed = value.trim();

  return isValidHexColor(trimmed) ? trimmed : null;
};

const normalizeUserCosmeticsRow = (row?: {
  avatarDecoration: string | null;
  profileEffect: string | null;
  nameplate: string | null;
  badges: string[] | null;
  avatarPosX: number;
  avatarPosY: number;
  avatarZoom: number;
  nameplatePosX: number;
  nameplatePosY: number;
  presenceStatus: string;
  customStatusText: string | null;
  customStatusEmoji: string | null;
  profileGradientStart: string | null;
  profileGradientEnd: string | null;
  profileBorderGlow: string | null;
  uiThemeMode: string;
  uiColorTheme: string;
  syncThemeToProfile: boolean;
  appIconStyle: string;
  appearancePrefs: Record<string, unknown> | null;
}): TUserCosmetics => {
  if (!row) {
    return {
      ...EMPTY_USER_COSMETICS,
      badges: [],
      appearancePrefs: { ...DEFAULT_APPEARANCE_PREFS }
    };
  }

  const uniqueBadges = Array.from(
    new Set(
      Array.isArray(row.badges)
        ? row.badges.filter(
            (badge): badge is string =>
              typeof badge === 'string' && badge.length > 0
          )
        : []
    )
  ).slice(0, MAX_EQUIPPED_BADGES);

  return {
    avatarDecoration: row.avatarDecoration ?? null,
    profileEffect: row.profileEffect ?? null,
    nameplate: row.nameplate ?? null,
    badges: uniqueBadges,
    avatarPosX: clampInt(row.avatarPosX, 0, 100, 50),
    avatarPosY: clampInt(row.avatarPosY, 0, 100, 50),
    avatarZoom: clampInt(row.avatarZoom, MIN_AVATAR_ZOOM, MAX_AVATAR_ZOOM, 100),
    nameplatePosX: clampInt(row.nameplatePosX, 0, 100, 50),
    nameplatePosY: clampInt(row.nameplatePosY, 0, 100, 50),
    presenceStatus: isPresenceStatus(row.presenceStatus)
      ? row.presenceStatus
      : 'online',
    customStatusText: normalizeOptionalString(
      row.customStatusText,
      MAX_CUSTOM_STATUS_LENGTH
    ),
    customStatusEmoji: normalizeOptionalString(
      row.customStatusEmoji,
      MAX_CUSTOM_STATUS_EMOJI_LENGTH
    ),
    profileGradientStart: normalizeOptionalColor(row.profileGradientStart),
    profileGradientEnd: normalizeOptionalColor(row.profileGradientEnd),
    profileBorderGlow: normalizeOptionalColor(row.profileBorderGlow),
    uiThemeMode: isUiThemeMode(row.uiThemeMode) ? row.uiThemeMode : 'dark',
    uiColorTheme: isUiColorTheme(row.uiColorTheme)
      ? row.uiColorTheme
      : 'default',
    syncThemeToProfile: Boolean(row.syncThemeToProfile),
    appIconStyle: isAppIconStyle(row.appIconStyle)
      ? row.appIconStyle
      : 'default',
    appearancePrefs: normalizeAppearancePrefs(row.appearancePrefs)
  };
};

const cosmeticsSelection = {
  avatarDecoration: userCosmetics.avatarDecoration,
  profileEffect: userCosmetics.profileEffect,
  nameplate: userCosmetics.nameplate,
  badges: userCosmetics.badges,
  avatarPosX: userCosmetics.avatarPosX,
  avatarPosY: userCosmetics.avatarPosY,
  avatarZoom: userCosmetics.avatarZoom,
  nameplatePosX: userCosmetics.nameplatePosX,
  nameplatePosY: userCosmetics.nameplatePosY,
  presenceStatus: userCosmetics.presenceStatus,
  customStatusText: userCosmetics.customStatusText,
  customStatusEmoji: userCosmetics.customStatusEmoji,
  profileGradientStart: userCosmetics.profileGradientStart,
  profileGradientEnd: userCosmetics.profileGradientEnd,
  profileBorderGlow: userCosmetics.profileBorderGlow,
  uiThemeMode: userCosmetics.uiThemeMode,
  uiColorTheme: userCosmetics.uiColorTheme,
  syncThemeToProfile: userCosmetics.syncThemeToProfile,
  appIconStyle: userCosmetics.appIconStyle,
  appearancePrefs: userCosmetics.appearancePrefs
};

const getUserCosmeticsByUserId = async (
  userId: number
): Promise<TUserCosmetics> => {
  const row = await db
    .select(cosmeticsSelection)
    .from(userCosmetics)
    .where(eq(userCosmetics.userId, userId))
    .get();

  return normalizeUserCosmeticsRow(row);
};

const getAllUserCosmeticsMap = async (): Promise<
  Record<number, TUserCosmetics>
> => {
  const rows = await db
    .select({
      userId: userCosmetics.userId,
      ...cosmeticsSelection
    })
    .from(userCosmetics)
    .all();

  const result: Record<number, TUserCosmetics> = {};

  for (const row of rows) {
    result[row.userId] = normalizeUserCosmeticsRow(row);
  }

  return result;
};

export {
  cosmeticsSelection,
  getAllUserCosmeticsMap,
  getUserCosmeticsByUserId,
  normalizeUserCosmeticsRow
};
