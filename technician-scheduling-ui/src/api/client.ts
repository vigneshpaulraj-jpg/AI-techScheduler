/**
 * Centralized Axios API client.
 *
 * RULES:
 * - This is the ONLY place where Axios is configured.
 * - Components MUST NOT import axios directly.
 * - All API calls go through this client or the bff.ts service layer.
 *
 * Features:
 * - Base URL from environment variable (falls back to localhost:8000)
 * - 15s request timeout
 * - JSON content-type defaults
 * - Response error normalization via interceptor
 * - Auth header injection point (ready for future token support)
 */

import axios, { type AxiosInstance, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { normalizeApiError } from './errors';

// ---------------------------------------------------------------------------
// Base URL — set VITE_API_BASE_URL in .env to override
// ---------------------------------------------------------------------------
const BASE_URL = (import.meta as unknown as { env: Record<string, string> }).env?.VITE_API_BASE_URL ?? 'http://localhost:8000';

// ---------------------------------------------------------------------------
// Axios instance
// ---------------------------------------------------------------------------
export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// ---------------------------------------------------------------------------
// Request interceptor — auth header injection point
// ---------------------------------------------------------------------------
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // TODO: inject auth token here when authentication is added
    // const token = getAuthToken();
    // if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// ---------------------------------------------------------------------------
// Response interceptor — normalize errors
// ---------------------------------------------------------------------------
apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error) => {
    const statusCode: number | undefined = error?.response?.status;
    const detail: string | undefined =
      error?.response?.data?.detail ??
      error?.response?.data?.message ??
      error?.message;

    return Promise.reject(normalizeApiError(statusCode, detail));
  }
);

/**
 * Typed GET helper — returns the response data directly.
 */
export async function apiGet<T>(url: string, params?: Record<string, string>): Promise<T> {
  const response = await apiClient.get<T>(url, { params });
  return response.data;
}

/**
 * Typed POST helper — returns the response data directly.
 */
export async function apiPost<TBody, TResponse>(url: string, body: TBody): Promise<TResponse> {
  const response = await apiClient.post<TResponse>(url, body);
  return response.data;
}

/**
 * Typed DELETE helper — returns true on 204, throws ApiError otherwise.
 */
export async function apiDelete(url: string): Promise<void> {
  await apiClient.delete(url);
}
