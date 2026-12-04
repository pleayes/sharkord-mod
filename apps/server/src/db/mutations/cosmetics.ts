import { TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';
import fs from 'fs/promises';
import { db } from '..';
import {
  clampInt,
  cosmeticAssetExists,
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
  publishCosmeticsAssetsChange,
  publishUserCosmeticsUpdate,
  resolveCosmeticFilePath,
  type TAppearancePrefs,
  type TCosmeticCategory,
  type TUserCosmetics
} from '../../helpers/cosmetics';
import {
  cosmeticsSelection,
  getUserCosmeticsByUserId,
  normalizeUserCosmeticsRow
} from '../queries/cosmetics';
import { userCosmetics } from '../schema';

type TUserCosmeticsPatch = Omit<Partial<TUserCosmetics>, 'appearancePrefs'> & {
  appearancePrefs?: Partial<TAppearancePrefs>;
};

const assertCosmeticExists = async (
  category: TCosmeticCategory,
  fileName: string
) => {
  const exists = await cosmeticAssetExists(category, fileName);

  if (!exists) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `Cosmetic asset "${fileName}" was not found in ${category}`
    });
  }
};

const sanitizeOptionalColorInput = (
  value: string | null | undefined,
  fallback: string | null
): string | null => {
  if (value === undefined) return fallback;
  if (value === null) return null;

  const trimmed = value.trim();

  if (!trimmed) return null;

  if (!isValidHexColor(trimmed)) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `Invalid hex color "${value}"`
    });
  }

  return trimmed;
};

const sanitizeOptionalTextInput = (
  value: string | null | undefined,
  fallback: string | null,
  maxLength: number,
  label: string
): string | null => {
  if (value === undefined) return fallback;
  if (value === null) return null;

  const trimmed = value.trim();

  if (!trimmed) return null;

  if (trimmed.length > maxLength) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `${label} cannot exceed ${maxLength} characters`
    });
  }

  return trimmed;
};

const upsertUserCosmetics = async (
  userId: number,
  patch: TUserCosmeticsPatch
): Promise<TUserCosmetics> => {
  const current = await getUserCosmeticsByUserId(userId);
  const checks: Promise<void>[] = [];

  let nextBadges = current.badges;

  if (patch.badges !== undefined) {
    const uniqueBadges = Array.from(
      new Set(patch.badges.filter((badge) => badge.length > 0))
    );

    if (uniqueBadges.length > MAX_EQUIPPED_BADGES) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: `You can equip at most ${MAX_EQUIPPED_BADGES} badges`
      });
    }

    for (const badge of uniqueBadges) {
      checks.push(assertCosmeticExists('badges', badge));
    }

    nextBadges = uniqueBadges;
  }

  if (patch.avatarDecoration) {
    checks.push(assertCosmeticExists('avatars', patch.avatarDecoration));
  }

  if (patch.profileEffect) {
    checks.push(assertCosmeticExists('effects', patch.profileEffect));
  }

  if (patch.nameplate) {
    checks.push(assertCosmeticExists('nameplates', patch.nameplate));
  }

  await Promise.all(checks);

  if (
    patch.presenceStatus !== undefined &&
    !isPresenceStatus(patch.presenceStatus)
  ) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `Invalid presence status "${patch.presenceStatus}"`
    });
  }

  if (patch.uiThemeMode !== undefined && !isUiThemeMode(patch.uiThemeMode)) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `Invalid UI theme mode "${patch.uiThemeMode}"`
    });
  }

  if (patch.uiColorTheme !== undefined && !isUiColorTheme(patch.uiColorTheme)) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `Invalid UI color theme "${patch.uiColorTheme}"`
    });
  }

  if (patch.appIconStyle !== undefined && !isAppIconStyle(patch.appIconStyle)) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: `Invalid app icon style "${patch.appIconStyle}"`
    });
  }

  const normalized: TUserCosmetics = {
    avatarDecoration:
      patch.avatarDecoration !== undefined
        ? patch.avatarDecoration
        : current.avatarDecoration,
    profileEffect:
      patch.profileEffect !== undefined
        ? patch.profileEffect
        : current.profileEffect,
    nameplate:
      patch.nameplate !== undefined ? patch.nameplate : current.nameplate,
    badges: nextBadges,
    avatarPosX:
      patch.avatarPosX !== undefined
        ? clampInt(patch.avatarPosX, 0, 100, current.avatarPosX)
        : current.avatarPosX,
    avatarPosY:
      patch.avatarPosY !== undefined
        ? clampInt(patch.avatarPosY, 0, 100, current.avatarPosY)
        : current.avatarPosY,
    avatarZoom:
      patch.avatarZoom !== undefined
        ? clampInt(
            patch.avatarZoom,
            MIN_AVATAR_ZOOM,
            MAX_AVATAR_ZOOM,
            current.avatarZoom
          )
        : current.avatarZoom,
    nameplatePosX:
      patch.nameplatePosX !== undefined
        ? clampInt(patch.nameplatePosX, 0, 100, current.nameplatePosX)
        : current.nameplatePosX,
    nameplatePosY:
      patch.nameplatePosY !== undefined
        ? clampInt(patch.nameplatePosY, 0, 100, current.nameplatePosY)
        : current.nameplatePosY,
    presenceStatus:
      patch.presenceStatus !== undefined
        ? patch.presenceStatus
        : current.presenceStatus,
    customStatusText: sanitizeOptionalTextInput(
      patch.customStatusText,
      current.customStatusText,
      MAX_CUSTOM_STATUS_LENGTH,
      'Custom status text'
    ),
    customStatusEmoji: sanitizeOptionalTextInput(
      patch.customStatusEmoji,
      current.customStatusEmoji,
      MAX_CUSTOM_STATUS_EMOJI_LENGTH,
      'Custom status emoji'
    ),
    profileGradientStart: sanitizeOptionalColorInput(
      patch.profileGradientStart,
      current.profileGradientStart
    ),
    profileGradientEnd: sanitizeOptionalColorInput(
      patch.profileGradientEnd,
      current.profileGradientEnd
    ),
    profileBorderGlow: sanitizeOptionalColorInput(
      patch.profileBorderGlow,
      current.profileBorderGlow
    ),
    uiThemeMode:
      patch.uiThemeMode !== undefined ? patch.uiThemeMode : current.uiThemeMode,
    uiColorTheme:
      patch.uiColorTheme !== undefined
        ? patch.uiColorTheme
        : current.uiColorTheme,
    syncThemeToProfile:
      patch.syncThemeToProfile !== undefined
        ? patch.syncThemeToProfile
        : current.syncThemeToProfile,
    appIconStyle:
      patch.appIconStyle !== undefined
        ? patch.appIconStyle
        : current.appIconStyle,
    appearancePrefs: patch.appearancePrefs
      ? normalizeAppearancePrefs({
          ...current.appearancePrefs,
          ...patch.appearancePrefs
        })
      : current.appearancePrefs
  };

  const now = Date.now();

  await db
    .insert(userCosmetics)
    .values({
      userId,
      avatarDecoration: normalized.avatarDecoration,
      profileEffect: normalized.profileEffect,
      nameplate: normalized.nameplate,
      badges: normalized.badges,
      avatarPosX: normalized.avatarPosX,
      avatarPosY: normalized.avatarPosY,
      avatarZoom: normalized.avatarZoom,
      nameplatePosX: normalized.nameplatePosX,
      nameplatePosY: normalized.nameplatePosY,
      presenceStatus: normalized.presenceStatus,
      customStatusText: normalized.customStatusText,
      customStatusEmoji: normalized.customStatusEmoji,
      profileGradientStart: normalized.profileGradientStart,
      profileGradientEnd: normalized.profileGradientEnd,
      profileBorderGlow: normalized.profileBorderGlow,
      uiThemeMode: normalized.uiThemeMode,
      uiColorTheme: normalized.uiColorTheme,
      syncThemeToProfile: normalized.syncThemeToProfile,
      appIconStyle: normalized.appIconStyle,
      appearancePrefs: normalized.appearancePrefs,
      updatedAt: now
    })
    .onConflictDoUpdate({
      target: userCosmetics.userId,
      set: {
        avatarDecoration: normalized.avatarDecoration,
        profileEffect: normalized.profileEffect,
        nameplate: normalized.nameplate,
        badges: normalized.badges,
        avatarPosX: normalized.avatarPosX,
        avatarPosY: normalized.avatarPosY,
        avatarZoom: normalized.avatarZoom,
        nameplatePosX: normalized.nameplatePosX,
        nameplatePosY: normalized.nameplatePosY,
        presenceStatus: normalized.presenceStatus,
        customStatusText: normalized.customStatusText,
        customStatusEmoji: normalized.customStatusEmoji,
        profileGradientStart: normalized.profileGradientStart,
        profileGradientEnd: normalized.profileGradientEnd,
        profileBorderGlow: normalized.profileBorderGlow,
        uiThemeMode: normalized.uiThemeMode,
        uiColorTheme: normalized.uiColorTheme,
        syncThemeToProfile: normalized.syncThemeToProfile,
        appIconStyle: normalized.appIconStyle,
        appearancePrefs: normalized.appearancePrefs,
        updatedAt: now
      }
    });

  publishUserCosmeticsUpdate(userId, normalized);

  return normalized;
};

const deleteCosmeticAsset = async (
  category: TCosmeticCategory,
  fileName: string
): Promise<{
  category: TCosmeticCategory;
  fileName: string;
  clearedUsersCount: number;
}> => {
  const filePath = resolveCosmeticFilePath(category, fileName);

  if (!filePath) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Invalid cosmetic file path'
    });
  }

  let isFile = false;

  try {
    const stats = await fs.stat(filePath);

    isFile = stats.isFile();
  } catch {
    isFile = false;
  }

  if (!isFile) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: `Cosmetic asset "${fileName}" was not found in ${category}`
    });
  }

  await fs.rm(filePath, { force: false });

  const now = Date.now();
  let clearedUsersCount = 0;

  if (category === 'badges') {
    const rows = await db
      .select({
        userId: userCosmetics.userId,
        ...cosmeticsSelection
      })
      .from(userCosmetics)
      .all();

    for (const row of rows) {
      if (!Array.isArray(row.badges) || !row.badges.includes(fileName)) {
        continue;
      }

      const nextBadges = row.badges.filter((badge) => badge !== fileName);

      await db
        .update(userCosmetics)
        .set({ badges: nextBadges, updatedAt: now })
        .where(eq(userCosmetics.userId, row.userId));

      publishUserCosmeticsUpdate(
        row.userId,
        normalizeUserCosmeticsRow({ ...row, badges: nextBadges })
      );
      clearedUsersCount += 1;
    }
  } else {
    const fieldColumn =
      category === 'avatars'
        ? userCosmetics.avatarDecoration
        : category === 'effects'
          ? userCosmetics.profileEffect
          : userCosmetics.nameplate;

    const rows = await db
      .select({
        userId: userCosmetics.userId,
        ...cosmeticsSelection
      })
      .from(userCosmetics)
      .where(eq(fieldColumn, fileName))
      .all();

    for (const row of rows) {
      const patch =
        category === 'avatars'
          ? { avatarDecoration: null }
          : category === 'effects'
            ? { profileEffect: null }
            : { nameplate: null };

      await db
        .update(userCosmetics)
        .set({ ...patch, updatedAt: now })
        .where(eq(userCosmetics.userId, row.userId));

      publishUserCosmeticsUpdate(
        row.userId,
        normalizeUserCosmeticsRow({ ...row, ...patch })
      );
      clearedUsersCount += 1;
    }
  }

  publishCosmeticsAssetsChange(category);

  return {
    category,
    fileName,
    clearedUsersCount
  };
};

export { deleteCosmeticAsset, upsertUserCosmetics };
export type { TUserCosmeticsPatch };
