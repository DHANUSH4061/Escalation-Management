const jwt = require("jsonwebtoken");

const requireJwtSecret = (_req, res, next) => {
  if (!process.env.JWT_SECRET) {
    return res.status(503).json({ message: "Authentication is not configured" });
  }
  next();
};

const protect = (req, res, next) => {
  if (!process.env.JWT_SECRET) {
    return res.status(503).json({ message: "Authentication is not configured" });
  }

  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token, access denied" });
  }
  try {
    req.user = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
    next();
  } catch (err) {
    res.status(401).json({ message: "Invalid token" });
  }
};
const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: "Forbidden: wrong role" });
  }
  next();
};

module.exports = { protect, authorize, requireJwtSecret };
