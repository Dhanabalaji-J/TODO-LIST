const jwt = require("jsonwebtoken");

function authenticateToken(req, res, next) {
    const authorization = req.headers.authorization || "";
    const [scheme, token] = authorization.split(" ");
    if (scheme !== "Bearer" || !token) {
        return res.status(401).json({ message: "Please log in to continue." });
    }
    if (!process.env.JWT_SECRET) {
        return res.status(503).json({ message: "Authentication is not configured on the server." });
    }
    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        return next();
    } catch {
        return res.status(401).json({ message: "Your session has expired. Please log in again." });
    }
}

module.exports = authenticateToken;
