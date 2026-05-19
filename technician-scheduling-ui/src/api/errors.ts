/**
 * Normalized API error types.
 *
 * All errors from the API layer are normalized into ApiError before
 * being surfaced to hooks or components. Components never see raw
 * Axios errors or HTTP status codes directly.
 */

export type ApiErrorCode =
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'CONFLICT'
  | 'SKILL_MISMATCH'
  | 'OVERLAP_CONFLICT'
  | 'LEAVE_CONFLICT'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly statusCode: number | null;
  readonly detail: string;

  constructor(code: ApiErrorCode, detail: string, statusCode: number | null = null) {
    super(detail);
    this.name = 'ApiError';
    this.code = code;
    this.statusCode = statusCode;
    this.detail = detail;
  }
}

/**
 * Map an HTTP status code + optional backend detail to a normalized ApiError.
 */
export function normalizeApiError(
  statusCode: number | undefined,
  detail: string | undefined,
  fallbackMessage = 'An unexpected error occurred.'
): ApiError {
  const message = detail ?? fallbackMessage;

  if (!statusCode) {
    return new ApiError('NETWORK_ERROR', 'Unable to reach the server. Check your connection.');
  }

  switch (statusCode) {
    case 400:
      // Distinguish skill mismatch from generic validation
      if (message.toLowerCase().includes('skill')) {
        return new ApiError('SKILL_MISMATCH', message, statusCode);
      }
      return new ApiError('VALIDATION_ERROR', message, statusCode);

    case 404:
      return new ApiError('NOT_FOUND', message, statusCode);

    case 409:
      if (message.toLowerCase().includes('leave')) {
        return new ApiError('LEAVE_CONFLICT', message, statusCode);
      }
      return new ApiError('OVERLAP_CONFLICT', message, statusCode);

    case 422:
      return new ApiError('VALIDATION_ERROR', message, statusCode);

    case 408:
      return new ApiError('TIMEOUT', 'The request timed out. Please try again.', statusCode);

    case 500:
    case 502:
    case 503:
      return new ApiError('SERVER_ERROR', 'The server encountered an error. Please try again.', statusCode);

    default:
      return new ApiError('UNKNOWN', message, statusCode);
  }
}

/**
 * User-friendly messages for each error code.
 * Use these in UI components for toast/inline error display.
 */
export const API_ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  NOT_FOUND: 'The requested resource was not found.',
  VALIDATION_ERROR: 'The request contained invalid data.',
  CONFLICT: 'This action conflicts with existing data.',
  SKILL_MISMATCH: 'The technician does not have the required skills for this job.',
  OVERLAP_CONFLICT: 'The technician already has an assignment during this time.',
  LEAVE_CONFLICT: 'The technician is on leave during this period.',
  NETWORK_ERROR: 'Unable to connect to the server.',
  TIMEOUT: 'The request timed out. Please try again.',
  SERVER_ERROR: 'A server error occurred. Please try again later.',
  UNKNOWN: 'An unexpected error occurred.',
};
