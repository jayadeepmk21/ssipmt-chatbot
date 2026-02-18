
import jwt from 'jsonwebtoken';

export const authenticate = (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith("Bearer")
    ) {
        token = req.headers.authorization.split(" ")[1];
    } else if (req.query.token) {
        // Support for SSE/WebSockets which can't send headers easily
        token = req.query.token;
    }

    if (!token) {
        return res.status(401).json({ error: "Not authorized to access this route" });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ error: "Invalid Token" });
    }
};
