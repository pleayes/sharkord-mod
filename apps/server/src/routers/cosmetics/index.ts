import { z } from 'zod';
import {
  deleteCosmeticAsset,
  upsertUserCosmetics
} from '../../db/mutations/cosmetics';
import { getAllUserCosmeticsMap } from '../../db/queries/cosmetics';
import {
  APP_ICON_STYLES,
  COSMETIC_CATEGORIES,
  COSMETIC_HEX_COLOR_REGEX,
  CUSTOM_THEME_BASES,
  isValidCustomAppIcon,
  listAllCosmeticAssets,
  MAX_AVATAR_ZOOM,
  MAX_CUSTOM_APP_ICON_LENGTH,
  MAX_CUSTOM_STATUS_EMOJI_LENGTH,
  MAX_CUSTOM_STATUS_LENGTH,
  MAX_EQUIPPED_BADGES,
  MESSAGE_DENSITIES,
  MIN_AVATAR_ZOOM,
  PRESENCE_STATUSES,
  subscribeCosmeticsAssetsChange,
  subscribeUserCosmeticsUpdate,
  UI_COLOR_THEMES,
  UI_THEME_MODES
} from '../../helpers/cosmetics';
import { protectedProcedure, t } from '../../utils/trpc';

const zAppearancePrefsPatch = z.object({
  messageDensity: z.enum(MESSAGE_DENSITIES).optional(),
  messageFontSize: z.number().int().min(12).max(20).optional(),
  messageGroupSpacing: z.number().int().min(8).max(24).optional(),
  showFormattingPreview: z.boolean().optional(),
  showSendButton: z.boolean().optional(),
  searchIncludeThreads: z.boolean().optional(),
  searchShortcutHint: z.boolean().optional(),
  streamerModeEnabled: z.boolean().optional(),
  streamerModeHideInvites: z.boolean().optional(),
  streamerModeDisableSounds: z.boolean().optional(),
  syncTheme: z.boolean().optional(),
  customAppIcon: z
    .string()
    .max(MAX_CUSTOM_APP_ICON_LENGTH)
    .refine(isValidCustomAppIcon, 'Invalid custom app icon image data URL')
    .nullable()
    .optional(),
  customTheme: z
    .object({
      base: z.enum(CUSTOM_THEME_BASES),
      colors: z
        .array(z.string().regex(COSMETIC_HEX_COLOR_REGEX))
        .min(2)
        .max(3),
      angle: z.number().int().min(0).max(360),
      intensity: z.number().int().min(0).max(100)
    })
    .optional()
});

const zProfileExtrasFields = {
  avatarPosX: z.number().int().min(0).max(100).optional(),
  avatarPosY: z.number().int().min(0).max(100).optional(),
  avatarZoom: z.number().int().min(MIN_AVATAR_ZOOM).max(MAX_AVATAR_ZOOM).optional(),
  nameplatePosX: z.number().int().min(0).max(100).optional(),
  nameplatePosY: z.number().int().min(0).max(100).optional(),
  presenceStatus: z.enum(PRESENCE_STATUSES).optional(),
  customStatusText: z.string().max(MAX_CUSTOM_STATUS_LENGTH).nullable().optional(),
  customStatusEmoji: z
    .string()
    .max(MAX_CUSTOM_STATUS_EMOJI_LENGTH)
    .nullable()
    .optional(),
  profileGradientStart: z
    .string()
    .regex(COSMETIC_HEX_COLOR_REGEX)
    .nullable()
    .optional(),
  profileGradientEnd: z
    .string()
    .regex(COSMETIC_HEX_COLOR_REGEX)
    .nullable()
    .optional(),
  profileBorderGlow: z
    .string()
    .regex(COSMETIC_HEX_COLOR_REGEX)
    .nullable()
    .optional(),
  uiThemeMode: z.enum(UI_THEME_MODES).optional(),
  uiColorTheme: z.enum(UI_COLOR_THEMES).optional(),
  syncThemeToProfile: z.boolean().optional(),
  appIconStyle: z.enum(APP_ICON_STYLES).optional(),
  appearancePrefs: zAppearancePrefsPatch.optional()
};

const listAssetsRoute = protectedProcedure.query(async () => {
  return listAllCosmeticAssets();
});

const getAllCosmeticsRoute = protectedProcedure.query(async () => {
  return getAllUserCosmeticsMap();
});

const updateCosmeticsRoute = protectedProcedure
  .input(
    z.object({
      avatarDecoration: z.string().min(1).nullable(),
      profileEffect: z.string().min(1).nullable(),
      nameplate: z.string().min(1).nullable(),
      badges: z.array(z.string().min(1)).max(MAX_EQUIPPED_BADGES),
      ...zProfileExtrasFields
    })
  )
  .mutation(async ({ ctx, input }) => {
    return upsertUserCosmetics(ctx.userId, input);
  });

const updateProfileExtrasRoute = protectedProcedure
  .input(z.object(zProfileExtrasFields))
  .mutation(async ({ ctx, input }) => {
    return upsertUserCosmetics(ctx.userId, input);
  });

const deleteCosmeticAssetRoute = protectedProcedure
  .input(
    z.object({
      category: z.enum(COSMETIC_CATEGORIES),
      fileName: z.string().min(1)
    })
  )
  .mutation(async ({ input }) => {
    return deleteCosmeticAsset(input.category, input.fileName);
  });

const onCosmeticsUpdateRoute = protectedProcedure.subscription(() => {
  return subscribeUserCosmeticsUpdate();
});

const onCosmeticsAssetsChangeRoute = protectedProcedure.subscription(() => {
  return subscribeCosmeticsAssetsChange();
});

export const cosmeticsRouter = t.router({
  listAssets: listAssetsRoute,
  getAll: getAllCosmeticsRoute,
  update: updateCosmeticsRoute,
  updateProfileExtras: updateProfileExtrasRoute,
  deleteAsset: deleteCosmeticAssetRoute,
  onUpdate: onCosmeticsUpdateRoute,
  onAssetsChange: onCosmeticsAssetsChangeRoute
});
