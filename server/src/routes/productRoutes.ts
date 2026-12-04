
import { Router } from "express";

import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireVerifiedEmail } from "../middleware/requireVerifiedEmail.js";
import { roleMiddleware } from "../middleware/roleMiddleware.js";

import {
  getUnits,
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";

/**
 * Protected product routes for Walo.
 * Roles control what each team member can do.
 */
const router = Router();

router.use(authMiddleware);
router.use(requireVerifiedEmail);

// All verified team members can view units and products.
router.get(
  "/units",
  roleMiddleware("owner", "manager", "employee"),
  getUnits
);

router.get(
  "/",
  roleMiddleware("owner", "manager", "employee"),
  getProducts
);

router.get(
  "/:id",
  roleMiddleware("owner", "manager", "employee"),
  getProduct
);

// Owners and managers can create and edit products.
router.post(
  "/",
  roleMiddleware("owner", "manager"),
  createProduct
);

router.patch(
  "/:id",
  roleMiddleware("owner", "manager"),
  updateProduct
);

// Only owners can delete products.
router.delete(
  "/:id",
  roleMiddleware("owner"),
  deleteProduct
);

export default router;
