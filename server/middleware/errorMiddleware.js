export class ApiError extends Error {
  constructor(statusCode, message, errors = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
  }
}

const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let errors = err.errors;

  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path || "resource"} identifier`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyValue || {})[0];
    message =
      duplicateField === "email"
        ? "An account with this email already exists"
        : `Duplicate value for ${duplicateField || "unique field"}`;
  } else if (err.name === "ValidationError") {
    statusCode = 422;
    const validationErrors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = validationErrors[0]?.message || "Validation failed";
    errors = validationErrors;
  } else if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid authentication token";
  } else if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Authentication token has expired";
  } else if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON payload";
  }

  const isProduction = process.env.NODE_ENV === "production";
  if (statusCode === 500 && isProduction) {
    message = "Internal server error";
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== "test") {
    console.error(err);
  }

  const response = {
    success: false,
    message,
  };

  if (errors && errors.length > 0) {
    response.errors = errors;
  }

  if (!isProduction && statusCode === 500 && err.stack) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

export default errorHandler;
