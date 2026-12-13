import axios, { AxiosError } from "axios";
import { STORAGE_KEYS } from "@/constants";
import type { ApiErrorResponse } from "@/types/api";
import { ApiClientError } from "./apiError";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

export const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    if (axios.isCancel(error)) {
      return Promise.reject(
        new ApiClientError({
          message: "Request was canceled",
          isCanceled: true,
        })
      );
    }

    if (!error.response) {
      return Promise.reject(
        new ApiClientError({
          message:
            "Unable to reach the OpsDesk server. Check your connection and ensure the API is running.",
          status: 0,
          isNetworkError: true,
        })
      );
    }

    const { status, data, config } = error.response;
    const requestUrl = config?.url ?? "";
    const isAuthAttempt =
      requestUrl.includes("/auth/login") || requestUrl.includes("/auth/register");

    if (status === 401 && !isAuthAttempt && unauthorizedHandler) {
      unauthorizedHandler();
    }

    const message = data?.message || getDefaultStatusMessage(status);

    return Promise.reject(
      new ApiClientError({
        message,
        status,
        errors: data?.errors,
      })
    );
  }
);

function getDefaultStatusMessage(status: number): string {
  switch (status) {
    case 400:
      return "Invalid request. Please check your input.";
    case 401:
      return "Your session has expired. Please sign in again.";
    case 403:
      return "You do not have permission to perform this action.";
    case 404:
      return "The requested resource was not found.";
    case 409:
      return "A conflict occurred with an existing resource.";
    case 422:
      return "Please fix the highlighted validation errors.";
    default:
      return "An unexpected server error occurred. Please try again.";
  }
}

export default axiosClient;
