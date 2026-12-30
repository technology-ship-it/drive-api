// Wraps async route handlers so any thrown error
// is passed to the error-handling middleware automatically.
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export default asyncHandler;
