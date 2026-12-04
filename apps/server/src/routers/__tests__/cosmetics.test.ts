import { UploadHeaders } from '@sharkord/shared';
import { afterEach, describe, expect, test } from 'bun:test';
import fs from 'fs/promises';
import path from 'path';
import { initTest, login } from '../../__tests__/helpers';
import { testsBaseUrl } from '../../__tests__/setup';
import {
  EMPTY_USER_COSMETICS,
  MAX_COSMETIC_FILE_SIZE,
  MAX_EQUIPPED_BADGES,
  type TCosmeticAsset
} from '../../helpers/cosmetics';
import {
  COSMETICS_AVATARS_PATH,
  COSMETICS_BADGES_PATH,
  COSMETICS_EFFECTS_PATH,
  COSMETICS_NAMEPLATES_PATH
} from '../../helpers/paths';

const VALID_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49,
  0x48, 0x44, 0x52
]);
const VALID_GIF = Buffer.from('GIF89a\x01\x00\x01\x00\x00\x00\x00;', 'binary');
const VALID_WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.from([0x04, 0x00, 0x00, 0x00]),
  Buffer.from('WEBP')
]);

describe('cosmetics', () => {
  const createdFiles: string[] = [];

  afterEach(async () => {
    for (const filePath of createdFiles.splice(0)) {
      await fs.rm(filePath, { force: true });
    }
  });

  test('lists files placed manually in cosmetics folders and ignores unsupported extensions', async () => {
    const manualAvatar = path.join(COSMETICS_AVATARS_PATH, 'neon-frame.gif');
    const manualIgnored = path.join(COSMETICS_AVATARS_PATH, 'notes.txt');

    await fs.writeFile(manualAvatar, VALID_GIF);
    await fs.writeFile(manualIgnored, 'not an image');
    createdFiles.push(manualAvatar, manualIgnored);

    const { caller } = await initTest();
    const assets = await caller.cosmetics.listAssets();

    expect(assets.avatars.some((a) => a.fileName === 'neon-frame.gif')).toBe(
      true
    );
    expect(assets.avatars.some((a) => a.fileName === 'notes.txt')).toBe(false);
  });

  test('serves cosmetic files under /public/cosmetics and blocks traversal or invalid extensions', async () => {
    const manualEffect = path.join(COSMETICS_EFFECTS_PATH, 'sparkle-aura.webp');

    await fs.writeFile(manualEffect, VALID_WEBP);
    createdFiles.push(manualEffect);

    const okRes = await fetch(
      `${testsBaseUrl}/public/cosmetics/effects/sparkle-aura.webp`
    );

    expect(okRes.status).toBe(200);
    expect(okRes.headers.get('Content-Type')).toBe('image/webp');
    expect(Buffer.from(await okRes.arrayBuffer())).toEqual(VALID_WEBP);

    const traversalRes = await fetch(
      `${testsBaseUrl}/public/cosmetics/effects/..%2F..%2Fdb.sqlite`
    );

    expect(traversalRes.status).toBe(404);

    const invalidCategoryRes = await fetch(
      `${testsBaseUrl}/public/cosmetics/unknown/sparkle-aura.webp`
    );

    expect(invalidCategoryRes.status).toBe(404);
  });

  test('uploads valid PNG/GIF/WEBP and enforces auth, magic bytes, and 8 MB limit', async () => {
    const loginRes = await login('testowner', 'password123');
    const { token } = (await loginRes.json()) as { token: string };

    // 401 when unauthenticated
    const unauthRes = await fetch(`${testsBaseUrl}/cosmetics-upload`, {
      method: 'POST',
      headers: {
        'x-cosmetic-category': 'nameplates',
        [UploadHeaders.ORIGINAL_NAME]: 'banner.png'
      },
      body: VALID_PNG
    });

    expect(unauthRes.status).toBe(401);

    // 400 when magic bytes do not match extension
    const fakePngRes = await fetch(`${testsBaseUrl}/cosmetics-upload`, {
      method: 'POST',
      headers: {
        'x-cosmetic-category': 'nameplates',
        [UploadHeaders.ORIGINAL_NAME]: 'fake.png',
        [UploadHeaders.TOKEN]: token
      },
      body: Buffer.from('not-a-real-png')
    });

    expect(fakePngRes.status).toBe(400);

    // 413 when > 8 MB
    const oversizedPayload = Buffer.alloc(MAX_COSMETIC_FILE_SIZE + 1, 0);
    const oversizedRes = await fetch(`${testsBaseUrl}/cosmetics-upload`, {
      method: 'POST',
      headers: {
        'x-cosmetic-category': 'nameplates',
        [UploadHeaders.ORIGINAL_NAME]: 'huge.png',
        [UploadHeaders.TOKEN]: token
      },
      body: oversizedPayload
    });

    expect(oversizedRes.status).toBe(413);

    // 200 when valid PNG
    const validRes = await fetch(`${testsBaseUrl}/cosmetics-upload`, {
      method: 'POST',
      headers: {
        'x-cosmetic-category': 'nameplates',
        [UploadHeaders.ORIGINAL_NAME]: 'cyber-plate.png',
        [UploadHeaders.TOKEN]: token
      },
      body: VALID_PNG
    });

    expect(validRes.status).toBe(200);

    const uploaded = (await validRes.json()) as TCosmeticAsset;

    expect(uploaded.category).toBe('nameplates');
    expect(uploaded.fileName).toBe('cyber-plate.png');
    expect(uploaded.url).toBe('/public/cosmetics/nameplates/cyber-plate.png');

    createdFiles.push(path.join(COSMETICS_NAMEPLATES_PATH, uploaded.fileName));
  });

  test('persists user cosmetics in SQLite, includes them in joinServer, and enforces max 5 badges', async () => {
    const avatarFile = path.join(COSMETICS_AVATARS_PATH, 'ring.png');

    await fs.writeFile(avatarFile, VALID_PNG);
    createdFiles.push(avatarFile);

    const badgeFiles: string[] = [];

    for (let i = 1; i <= MAX_EQUIPPED_BADGES + 1; i++) {
      const fileName = `badge-${i}.png`;
      const fullPath = path.join(COSMETICS_BADGES_PATH, fileName);

      await fs.writeFile(fullPath, VALID_PNG);
      createdFiles.push(fullPath);
      badgeFiles.push(fileName);
    }

    const { caller } = await initTest(1);

    // Rejects > 5 badges
    await expect(
      caller.cosmetics.update({
        avatarDecoration: 'ring.png',
        profileEffect: null,
        nameplate: null,
        badges: badgeFiles
      })
    ).rejects.toThrow();

    // Rejects nonexistent file
    await expect(
      caller.cosmetics.update({
        avatarDecoration: 'does-not-exist.png',
        profileEffect: null,
        nameplate: null,
        badges: []
      })
    ).rejects.toThrow();

    // Accepts valid selection with 5 badges
    const equippedBadges = badgeFiles.slice(0, MAX_EQUIPPED_BADGES);
    const updated = await caller.cosmetics.update({
      avatarDecoration: 'ring.png',
      profileEffect: null,
      nameplate: null,
      badges: equippedBadges
    });

    expect(updated).toEqual({
      ...EMPTY_USER_COSMETICS,
      avatarDecoration: 'ring.png',
      profileEffect: null,
      nameplate: null,
      badges: equippedBadges
    });

    const allMap = await caller.cosmetics.getAll();

    expect(allMap[1]).toEqual(updated);

    const reconnected = await initTest(1);

    expect(reconnected.initialData.userCosmetics[1]).toEqual(updated);
  });

  test('persists framing, presence status, custom status, and 2-color gradient without overwriting cosmetics', async () => {
    const avatarFile = path.join(COSMETICS_AVATARS_PATH, 'halo.png');

    await fs.writeFile(avatarFile, VALID_PNG);
    createdFiles.push(avatarFile);

    const { caller } = await initTest(1);

    await caller.cosmetics.update({
      avatarDecoration: 'halo.png',
      profileEffect: null,
      nameplate: null,
      badges: []
    });

    const updated = await caller.cosmetics.updateProfileExtras({
      avatarPosX: 35,
      avatarPosY: 65,
      avatarZoom: 145,
      nameplatePosX: 20,
      nameplatePosY: 80,
      presenceStatus: 'dnd',
      customStatusEmoji: '🎧',
      customStatusText: 'Escuchando música',
      profileGradientStart: '#1e1b4b',
      profileGradientEnd: '#09090b',
      profileBorderGlow: '#8b5cf6'
    });

    expect(updated).toEqual({
      ...EMPTY_USER_COSMETICS,
      avatarDecoration: 'halo.png',
      profileEffect: null,
      nameplate: null,
      badges: [],
      avatarPosX: 35,
      avatarPosY: 65,
      avatarZoom: 145,
      nameplatePosX: 20,
      nameplatePosY: 80,
      presenceStatus: 'dnd',
      customStatusEmoji: '🎧',
      customStatusText: 'Escuchando música',
      profileGradientStart: '#1e1b4b',
      profileGradientEnd: '#09090b',
      profileBorderGlow: '#8b5cf6'
    });

    // Rejects invalid hex color
    await expect(
      caller.cosmetics.updateProfileExtras({
        profileGradientStart: 'not-a-color'
      })
    ).rejects.toThrow();

    // Rejects > 80-char custom status
    await expect(
      caller.cosmetics.updateProfileExtras({
        customStatusText: 'a'.repeat(81)
      })
    ).rejects.toThrow();

    const reconnected = await initTest(1);

    expect(reconnected.initialData.userCosmetics[1]).toEqual(updated);
  });

  test('persists theme mode, color theme, app icon, and appearance preferences', async () => {
    const { caller } = await initTest(1);

    const updated = await caller.cosmetics.updateProfileExtras({
      uiThemeMode: 'amoled',
      uiColorTheme: 'royal-violet',
      syncThemeToProfile: true,
      appIconStyle: 'indigo',
      appearancePrefs: {
        messageDensity: 'compact',
        messageFontSize: 16,
        showSendButton: false,
        streamerModeEnabled: true
      }
    });

    expect(updated.uiThemeMode).toBe('amoled');
    expect(updated.uiColorTheme).toBe('royal-violet');
    expect(updated.syncThemeToProfile).toBe(true);
    expect(updated.appIconStyle).toBe('indigo');
    expect(updated.appearancePrefs.messageDensity).toBe('compact');
    expect(updated.appearancePrefs.messageFontSize).toBe(16);
    expect(updated.appearancePrefs.showSendButton).toBe(false);
    expect(updated.appearancePrefs.streamerModeEnabled).toBe(true);
    expect(updated.appearancePrefs.showFormattingPreview).toBe(true);

    const reconnected = await initTest(1);

    expect(reconnected.initialData.userCosmetics[1]).toEqual(updated);
  });

  test('persists ash mode, extra color themes, syncTheme toggle, and custom browser tab icon', async () => {
    const { caller } = await initTest(1);
    const pngDataUrl = `data:image/png;base64,${VALID_PNG.toString('base64')}`;

    const updated = await caller.cosmetics.updateProfileExtras({
      uiThemeMode: 'ash',
      uiColorTheme: 'midnight-mint',
      appearancePrefs: {
        syncTheme: false,
        customAppIcon: pngDataUrl
      }
    });

    expect(updated.uiThemeMode).toBe('ash');
    expect(updated.uiColorTheme).toBe('midnight-mint');
    expect(updated.appearancePrefs.syncTheme).toBe(false);
    expect(updated.appearancePrefs.customAppIcon).toBe(pngDataUrl);

    await expect(
      caller.cosmetics.updateProfileExtras({
        appearancePrefs: {
          customAppIcon: 'javascript:alert(1)'
        }
      })
    ).rejects.toThrow();

    await expect(
      caller.cosmetics.updateProfileExtras({
        appearancePrefs: {
          customAppIcon: 'data:image/svg+xml;base64,PHN2Zz4='
        }
      })
    ).rejects.toThrow();

    const reconnected = await initTest(1);

    expect(reconnected.initialData.userCosmetics[1]).toEqual(updated);

    const cleared = await caller.cosmetics.updateProfileExtras({
      appearancePrefs: {
        customAppIcon: null
      }
    });

    expect(cleared.appearancePrefs.customAppIcon).toBeNull();
  });

  test('persists custom 2-stop and 3-stop gradient themes in appearancePrefs and rejects invalid inputs', async () => {
    const { caller } = await initTest(1);

    const threeStop = await caller.cosmetics.updateProfileExtras({
      uiColorTheme: 'custom',
      appearancePrefs: {
        customTheme: {
          base: 'dark',
          colors: ['#5865f2', '#a855f7', '#ec4899'],
          angle: 215,
          intensity: 80
        }
      }
    });

    expect(threeStop.uiColorTheme).toBe('custom');
    expect(threeStop.appearancePrefs.customTheme).toEqual({
      base: 'dark',
      colors: ['#5865f2', '#a855f7', '#ec4899'],
      angle: 215,
      intensity: 80
    });

    const reconnected = await initTest(1);

    expect(reconnected.initialData.userCosmetics[1]).toEqual(threeStop);

    const twoStop = await caller.cosmetics.updateProfileExtras({
      uiColorTheme: 'custom',
      appearancePrefs: {
        customTheme: {
          base: 'light',
          colors: ['#0ea5e9', '#10b981'],
          angle: 45,
          intensity: 35
        }
      }
    });

    expect(twoStop.appearancePrefs.customTheme).toEqual({
      base: 'light',
      colors: ['#0ea5e9', '#10b981'],
      angle: 45,
      intensity: 35
    });

    await expect(
      caller.cosmetics.updateProfileExtras({
        appearancePrefs: {
          customTheme: {
            base: 'dark',
            colors: ['#5865f2'],
            angle: 120,
            intensity: 50
          }
        }
      })
    ).rejects.toThrow();

    await expect(
      caller.cosmetics.updateProfileExtras({
        appearancePrefs: {
          customTheme: {
            base: 'dark',
            colors: ['#5865f2', '#a855f7', '#ec4899', '#f59e0b'],
            angle: 120,
            intensity: 50
          }
        }
      })
    ).rejects.toThrow();

    await expect(
      caller.cosmetics.updateProfileExtras({
        appearancePrefs: {
          customTheme: {
            base: 'dark',
            colors: ['not-hex', '#a855f7'],
            angle: 400,
            intensity: 150
          }
        }
      })
    ).rejects.toThrow();
  });

  test('allows any authenticated user to delete cosmetic assets, blocks traversal, and cleans equipped user references', async () => {
    const avatarFile = path.join(COSMETICS_AVATARS_PATH, 'to-delete-ring.png');
    const badgeFile = path.join(COSMETICS_BADGES_PATH, 'to-delete-badge.png');

    await fs.writeFile(avatarFile, VALID_PNG);
    await fs.writeFile(badgeFile, VALID_PNG);
    createdFiles.push(avatarFile, badgeFile);

    const { caller: ownerCaller } = await initTest(1);
    const { caller: memberCaller } = await initTest(2);

    await memberCaller.cosmetics.update({
      avatarDecoration: 'to-delete-ring.png',
      profileEffect: null,
      nameplate: null,
      badges: ['to-delete-badge.png']
    });

    // Traversal is still blocked
    await expect(
      memberCaller.cosmetics.deleteAsset({
        category: 'avatars',
        fileName: '../db.sqlite'
      })
    ).rejects.toThrow();

    // Any authenticated user (userId 2) can delete an uploaded cosmetic
    const avatarDeleteResult = await memberCaller.cosmetics.deleteAsset({
      category: 'avatars',
      fileName: 'to-delete-ring.png'
    });

    expect(avatarDeleteResult).toEqual({
      category: 'avatars',
      fileName: 'to-delete-ring.png',
      clearedUsersCount: 1
    });
    expect(await fs.exists(avatarFile)).toBe(false);

    const badgeDeleteResult = await ownerCaller.cosmetics.deleteAsset({
      category: 'badges',
      fileName: 'to-delete-badge.png'
    });

    expect(badgeDeleteResult).toEqual({
      category: 'badges',
      fileName: 'to-delete-badge.png',
      clearedUsersCount: 1
    });
    expect(await fs.exists(badgeFile)).toBe(false);

    const allMap = await ownerCaller.cosmetics.getAll();

    expect(allMap[2]?.avatarDecoration).toBeNull();
    expect(allMap[2]?.badges).toEqual([]);
  });
});
