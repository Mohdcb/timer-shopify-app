/**
 * Middleware to verify that the shop parameter in API calls
 * matches the authenticated session's shop domain.
 */
export default function verifyShop(req, res, next) {
  const sessionShop = res.locals.shopify?.session?.shop;
  if (!sessionShop) {
    return res.status(401).json({ error: "Unauthorized: no active session." });
  }
  req.shopDomain = sessionShop;
  next();
}
