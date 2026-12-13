import type { ApiErrorDetail } from "@/types/api";

export class ApiClientError extends Error {
  status: number;
  errors?: ApiErrorDetail[];
  isNetworkError: boolean;
  isCanceled: boolean;

  constructor({
    message,
    status = 0,
    errors,
    isNetworkError = false,
    isCanceled = false,
  }: {
    message: string;
    status?: number;
    errors?: ApiErrorDetail[];
    isNetworkError?: boolean;
    isCanceled?: boolean;
  }) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.errors = errors;
    this.isNetworkError = isNetworkError;
    this.isCanceled = isCanceled;
  }
}

export function getErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (error instanceof ApiClientError) {
    return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
