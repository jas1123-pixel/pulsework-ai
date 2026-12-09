import { Router } from "express";
import { getActivities } from "../controllers/activityController.js";
import requireAuth from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();
router.use(requireAuth, authorize("user:manage"));

router.get("/", getActivities);

export default router;
