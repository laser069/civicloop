const STATUS_BY_CODE: Record<string, number> = {
  "invalid-argument": 400,
  unauthenticated: 401,
  "permission-denied": 403,
  "not-found": 404,
  "already-exists": 409,
  "failed-precondition": 409,
};

export class AppError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.status = STATUS_BY_CODE[code] ?? 500;
  }
}
