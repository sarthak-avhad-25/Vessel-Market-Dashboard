/**
 * Simple role gate driven by the x-role request header ("admin" | "user").
 * Fails closed: missing or unrecognized roles are rejected with 403.
 */
export function requireAdmin(req, res, next) {
  const role = (req.get('x-role') ?? '').trim().toLowerCase();

  if (role !== 'admin') {
    return res.status(403).json({
      error: 'Forbidden: admin role required.',
    });
  }

  return next();
}
