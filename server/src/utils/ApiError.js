// A custom error that carries an HTTP status code.
// Usage: throw new ApiError(404, 'File not found');
class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

export default ApiError;
