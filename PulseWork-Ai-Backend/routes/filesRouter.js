import { Router } from "express";
import { deleteDocument, listDocuments, uploadDocument } from "../controllers/documentQaController.js";
import requireAuth from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/authorize.js";
import csrfProtect from "../middleware/csrfProtect.js";
import { pdfUpload } from "../middleware/uploadMiddleware.js";

const router = Router();
router.use(requireAuth, authorize("upload:write"), csrfProtect);

router.get("/", listDocuments);
router.post("/upload", pdfUpload.single("file"), uploadDocument);
router.delete("/:id", deleteDocument);

export default router;
