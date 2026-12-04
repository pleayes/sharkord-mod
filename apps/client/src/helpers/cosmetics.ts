import {
  ALLOWED_COSMETIC_EXTENSIONS,
  MAX_COSMETIC_FILE_SIZE,
  type TCosmeticAsset,
  type TCosmeticCategory
} from '@/features/server/cosmetics/types';
import { UploadHeaders } from '@sharkord/shared';
import i18next from 'i18next';
import { toast } from 'sonner';
import { getUrlFromServer } from './get-file-url';
import { getSessionStorageItem, SessionStorageKey } from './storage';

const getCosmeticUrl = (
  category: TCosmeticCategory,
  fileName: string | null | undefined
): string | undefined => {
  if (!fileName) return undefined;

  return `${getUrlFromServer()}/public/cosmetics/${category}/${encodeURIComponent(fileName)}`;
};

const formatCosmeticName = (fileName: string): string => {
  const dotIndex = fileName.lastIndexOf('.');
  const stem = dotIndex > 0 ? fileName.slice(0, dotIndex) : fileName;
  const formatted = stem.replace(/[-_]+/g, ' ').trim();

  return formatted || fileName;
};

const isAllowedCosmeticFileName = (fileName: string): boolean => {
  const lower = fileName.toLowerCase();

  return ALLOWED_COSMETIC_EXTENSIONS.some((ext) => lower.endsWith(ext));
};

const uploadCosmeticAsset = async (
  category: TCosmeticCategory,
  file: File
): Promise<TCosmeticAsset | undefined> => {
  if (!isAllowedCosmeticFileName(file.name)) {
    toast.error(
      i18next.t('cosmeticsInvalidFileType', {
        ns: 'settings',
        defaultValue: 'Only .gif, .png, and .webp files are allowed.'
      })
    );
    return undefined;
  }

  if (file.size === 0) {
    toast.error(
      i18next.t('cosmeticsEmptyFile', {
        ns: 'settings',
        defaultValue: 'The selected file is empty.'
      })
    );
    return undefined;
  }

  if (file.size > MAX_COSMETIC_FILE_SIZE) {
    toast.error(
      i18next.t('cosmeticsFileTooLarge', {
        ns: 'settings',
        defaultValue: 'File exceeds the 8 MB maximum size.'
      })
    );
    return undefined;
  }

  const url = getUrlFromServer();

  return new Promise<TCosmeticAsset | undefined>((resolve) => {
    const xhr = new XMLHttpRequest();

    xhr.open('POST', `${url}/cosmetics-upload`);

    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.setRequestHeader('x-cosmetic-category', category);
    xhr.setRequestHeader(
      UploadHeaders.ORIGINAL_NAME,
      encodeURIComponent(file.name.trim())
    );
    xhr.setRequestHeader(
      UploadHeaders.TOKEN,
      getSessionStorageItem(SessionStorageKey.TOKEN) ?? ''
    );

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as TCosmeticAsset);
        } catch {
          toast.error(xhr.statusText || 'Failed to parse upload response');
          resolve(undefined);
        }
      } else {
        try {
          const errorData = JSON.parse(xhr.responseText) as { error?: string };

          toast.error(errorData.error || xhr.statusText);
        } catch {
          toast.error(xhr.statusText);
        }

        resolve(undefined);
      }
    });

    xhr.addEventListener('error', () => {
      toast.error(i18next.t('uploadFailed', { ns: 'common' }));
      resolve(undefined);
    });

    xhr.send(file);
  });
};

export {
  formatCosmeticName,
  getCosmeticUrl,
  isAllowedCosmeticFileName,
  uploadCosmeticAsset
};
