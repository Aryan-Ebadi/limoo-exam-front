/**
 * هم‌تراز با سقف آپلود پنل: limoo-backend/middlewares/multer.js
 * (MAX_FILE_SIZE_BYTES)
 */
export const PANEL_MAX_UPLOAD_FILE_SIZE_BYTES = 7 * 1024 * 1024;
export const PANEL_MAX_UPLOAD_FILE_SIZE_MB =
  PANEL_MAX_UPLOAD_FILE_SIZE_BYTES / (1024 * 1024);

export function getUploadSizeExceededMessage(): string {
  return `حجم فایل نباید بیشتر از ${PANEL_MAX_UPLOAD_FILE_SIZE_MB} مگابایت باشد.`;
}

export function isUploadFileTooLarge(file: File): boolean {
  return file.size > PANEL_MAX_UPLOAD_FILE_SIZE_BYTES;
}
