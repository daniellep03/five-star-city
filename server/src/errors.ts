/**
 * Typed application errors. Throwing one of these anywhere in a request lets the
 * central errorHandler translate it into a consistent JSON body with the right
 * HTTP status — handlers never format error responses themselves.
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(400, 'validation_error', message);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(404, 'not_found', message);
  }
}

export class ProviderError extends AppError {
  constructor(message: string) {
    super(502, 'provider_error', message);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required.') {
    super(401, 'unauthorized', message);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, 'conflict', message);
  }
}

/**
 * The caller is authenticated but is not allowed to touch this resource.
 * Central to Privacy & Safety by Design: prevents IDOR (accessing another
 * user's private data by guessing an id).
 */
export class ForbiddenError extends AppError {
  constructor(message = 'You do not have access to this resource.') {
    super(403, 'forbidden', message);
  }
}
