export class AppError extends Error {
    constructor(public statusCode: number, message: string) {
        super(message);
        this.statusCode = statusCode;
        this.name = this.constructor.name;
        Error.captureStackTrace(this, this.constructor);
    };
}

export class ServerError extends AppError {
    constructor(message: string) {
        super(500, message);
    }
}

export class NotFoundError extends AppError {
    constructor(message: string) {
        super(404, message);
    }
}

export class ConflictError extends AppError {
    constructor(message: string) {
        super(409, message);
    }
}

export class ValidationError extends AppError {
    constructor(message: string) {
        super(400, message);
    }
}

export class AuthenticationError extends AppError {
    constructor(message = 'Unauthenticated - valid credentials are required') {
        super(401, message);
    }
}

export class AuthorizationError extends AppError {
    constructor() {
        super(403, 'Forbidden');
    }
}