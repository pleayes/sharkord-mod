import { UploadHeaders } from '@sharkord/shared';
import fs from 'fs/promises';
import http from 'http';
import path from 'path';
import { getUserByToken } from '../db/queries/users';
import {
  buildCosmeticPublicUrl,
  getCosmeticCategoryDir,
  getUniqueCosmeticFileName,
  isCosmeticCategory,
  MAX_COSMETIC_FILE_SIZE,
  publishCosmeticsAssetsChange,
  sanitizeCosmeticFileName,
  toCosmeticDisplayName,
  validateCosmeticFileSignature,
  type TCosmeticAsset
} from '../helpers/cosmetics';
import { getWsInfo } from '../helpers/get-ws-info';
import { getRateLimit } from '../helpers/rate-limits';
import { ensureDir } from '../utils/fs';
import { createRateLimiter } from '../utils/rate-limiters/rate-limiter';
import {
  enforceHttpRateLimit,
  getRawBody,
  getRequestToken,
  sendJsonError
} from './helpers';

const cosmeticsUploadRateLimiter = createRateLimiter({
  getLimit: () => getRateLimit()
});

const getHeaderString = (
  req: http.IncomingMessage,
  name: string
): string | undefined => {
  const value = req.headers[name.toLowerCase()];
  const first = Array.isArray(value) ? value[0] : value;

  return first?.trim() || undefined;
};

const cosmeticsUploadRouteHandler = async (
  req: http.IncomingMessage,
  res: http.ServerResponse,
  { url }: { url: URL }
) => {
  const allowed = enforceHttpRateLimit(
    res,
    cosmeticsUploadRateLimiter,
    getWsInfo(undefined, req)?.ip,
    {
      route: '/cosmetics-upload',
      message: 'Too many uploads. Please try again shortly.'
    }
  );

  if (!allowed) {
    req.resume();
    return;
  }

  const token = getRequestToken(req);
  const user = await getUserByToken(token);

  if (!user) {
    req.resume();
    sendJsonError(res, 401, 'Unauthorized');
    return;
  }

  const rawCategory =
    getHeaderString(req, 'x-cosmetic-category') ??
    url.searchParams.get('category') ??
    '';

  if (!isCosmeticCategory(rawCategory)) {
    req.resume();
    sendJsonError(res, 400, 'Invalid cosmetic category');
    return;
  }

  const rawOriginalName = getHeaderString(req, UploadHeaders.ORIGINAL_NAME);

  if (!rawOriginalName) {
    req.resume();
    sendJsonError(res, 400, 'Missing file name');
    return;
  }

  const safeName = sanitizeCosmeticFileName(rawOriginalName);

  if (!safeName) {
    req.resume();
    sendJsonError(res, 400, 'Only .gif, .png, and .webp files are allowed');
    return;
  }

  const contentLengthHeader = getHeaderString(
    req,
    UploadHeaders.CONTENT_LENGTH
  );

  let declaredContentLength: number | undefined;

  if (contentLengthHeader !== undefined) {
    const parsed = Number(contentLengthHeader);

    if (!Number.isInteger(parsed) || parsed <= 0) {
      req.resume();
      sendJsonError(res, 400, 'Invalid content length');
      return;
    }

    if (parsed > MAX_COSMETIC_FILE_SIZE) {
      req.resume();
      req.on('end', () => {
        sendJsonError(
          res,
          413,
          'Cosmetic file exceeds the maximum allowed size of 8 MB'
        );
      });
      return;
    }

    declaredContentLength = parsed;
  }

  const body = await getRawBody(req, MAX_COSMETIC_FILE_SIZE);

  if (body.length === 0) {
    sendJsonError(res, 400, 'Empty file');
    return;
  }

  if (
    declaredContentLength !== undefined &&
    body.length !== declaredContentLength
  ) {
    sendJsonError(res, 400, 'Upload did not match the declared size');
    return;
  }

  const ext = path.extname(safeName).toLowerCase();

  if (!validateCosmeticFileSignature(body, ext)) {
    sendJsonError(res, 400, 'Invalid image file format');
    return;
  }

  const categoryDir = getCosmeticCategoryDir(rawCategory);

  await ensureDir(categoryDir);

  const fileName = await getUniqueCosmeticFileName(rawCategory, safeName);
  const filePath = path.join(categoryDir, fileName);

  await fs.writeFile(filePath, body);

  const stats = await fs.stat(filePath);

  publishCosmeticsAssetsChange(rawCategory);

  const asset: TCosmeticAsset = {
    category: rawCategory,
    fileName,
    name: toCosmeticDisplayName(fileName),
    url: buildCosmeticPublicUrl(rawCategory, fileName),
    size: stats.size,
    updatedAt: Math.floor(stats.mtimeMs)
  };

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(asset));
};

export { cosmeticsUploadRouteHandler };
