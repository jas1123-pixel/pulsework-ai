import { Router } from "express";
import rateLimit from "express-rate-limit";
import { askDocumentQuestion } from "../controllers/documentQaController.js";
import requireAuth from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/authorize.js";
import csrfProtect from "../middleware/csrfProtect.js";
import { logSecurityEvent } from "../services/securityLog.js";

const router = Router();
const qaLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logSecurityEvent("rate_limit", req);
    res.status(429).json({ message: "Too many AI requests. Try again later." });
  },
});

router.post("/ask", requireAuth, authorize("ai:use"), csrfProtect, qaLimiter, askDocumentQuestion);

export default router;
