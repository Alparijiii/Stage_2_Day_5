import express from "express";
import {
  getProduct,
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  filterProducts,
} from "../controllers/product";
import { createUser, getUsers, userPoints } from "../controllers/user";
import { transferPoints } from "../controllers/transaction";
import { createOrder } from "../controllers/order";
import {
  getSupplier,
  getSuppliers,
  updateSupplier,
  deleteSupplier,
} from "../controllers/supplier";
import { updateStock } from "../controllers/update-stock";
import { adjustStocks } from "../controllers/adjust-stock";
import { register, login } from "../controllers/auth-user";
import { registerSupplier, loginSupplier } from "../controllers/auth-supplier";
import { authMiddleware } from "../middleware/auth-middleware";
import { authorizeRoles } from "../middleware/role-middleware";

export const router = express.Router();

router.post("/auth/register", register);
router.post("/auth/login", login);

router.post("/auth/register-supplier", registerSupplier);
router.post("/auth/login-supplier", loginSupplier);

router.post("/users", createUser);
router.get("/users", getUsers);
router.get("/user-points/:id", userPoints);
router.post("/transfer-points", authMiddleware, transferPoints);

router.get("/products", getProducts, filterProducts);
router.get("/product/:id", getProduct);
router.post("/product", authMiddleware, authorizeRoles(["admin"]), createProduct);
router.put("/product/:id", authMiddleware, authorizeRoles(["admin"]), updateProduct);
router.delete("/product/:id", authMiddleware, authorizeRoles(["admin"]), deleteProduct);

router.post("/order", authMiddleware, authorizeRoles(["user", "admin"]), createOrder);

router.get("/suppliers", authMiddleware, authorizeRoles(["admin"]), getSuppliers);
router.get("/supplier/:id", authMiddleware, authorizeRoles(["admin"]), getSupplier);
router.put("/supplier/:id", authMiddleware, authorizeRoles(["admin"]), updateSupplier);
router.delete("/supplier/:id", authMiddleware, authorizeRoles(["admin"]), deleteSupplier);

router.post("/stocks", authMiddleware, authorizeRoles(["admin"]), updateStock);

router.post(
  "/suppliers/stocks",
  authMiddleware,
  authorizeRoles(["supplier", "admin"]),
  adjustStocks
);

export default router;