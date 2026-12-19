const { ApiError, handler } = require('./http');

function account(event) {
  const claims = event.requestContext?.authorizer?.jwt?.claims;
  if (claims?.token_use !== 'access' || !claims.sub) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue.');
  }
  const groups = String(claims['cognito:groups'] ?? '').match(/[\w-]+/g) ?? [];
  const role = groups.includes('admins') ? 'admin' : groups.includes('volunteers') ? 'volunteer' : null;
  if (!role) throw new ApiError(403, 'FORBIDDEN', 'Your account needs an assigned role.');
  return { userId: claims.sub, name: claims.username || claims.sub, role };
}

function protectedHandler(run, { role, status } = {}) {
  return handler((event) => {
    const user = account(event);
    if (role && user.role !== role) {
      throw new ApiError(403, 'FORBIDDEN', 'Your role cannot perform this action.');
    }
    return run(event, user);
  }, status);
}

exports.config = handler(() => ({
  region: process.env.AWS_REGION,
  clientId: process.env.AUTH_CLIENT_ID,
}));
exports.me = protectedHandler((_event, user) => user);
exports.protectedHandler = protectedHandler;
