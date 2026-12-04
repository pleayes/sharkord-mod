import http from 'http';
import {
  getCosmeticMimeType,
  isCosmeticCategory,
  resolveCosmeticFilePath
} from '../helpers/cosmetics';
import { sendFile, sendJsonError } from './helpers';

const cosmeticsPublicRouteHandler = async (
  req: http.IncomingMessage,
  res: http.ServerResponse,
  { url }: { url: URL }
) => {
  const segments = url.pathname.replace(/^\/+/, '').split('/');

  // Expected exact path: /public/cosmetics/<category>/<filename>
  if (segments.length !== 4 || segments[0] !== 'public' || segments[1] !== 'cosmetics') {
    sendJsonError(res, 404, 'Cosmetic file not found');
    return;
  }

  let category: string;
  let fileName: string;

  try {
    category = decodeURIComponent(segments[2] ?? '');
    fileName = decodeURIComponent(segments[3] ?? '');
  } catch {
    sendJsonError(res, 400, 'Invalid URL encoding');
    return;
  }

  if (!isCosmeticCategory(category)) {
    sendJsonError(res, 404, 'Cosmetic file not found');
    return;
  }

  const filePath = resolveCosmeticFilePath(category, fileName);

  if (!filePath) {
    sendJsonError(res, 404, 'Cosmetic file not found');
    return;
  }

  await sendFile(req, res, filePath, {
    cacheControl: 'public, max-age=3600, must-revalidate',
    contentType: getCosmeticMimeType(fileName),
    contentDisposition: 'inline',
    notFoundMessage: 'Cosmetic file not found'
  });
};

export { cosmeticsPublicRouteHandler };
