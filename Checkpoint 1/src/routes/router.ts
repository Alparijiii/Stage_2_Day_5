import express from "express";

import { register, login } from "../controllers/auth-user";
import { authorizeRoles } from "../middleware/role-middleware";
import { getProduct,getProducts, filterProducts } from "../controllers/product";
import { createOrder } from "../controllers/order";

export const router = express.Router();

router.post("/auth/register", register);
router.post("/auth/login", login);

router.get("/products", getProducts, filterProducts);
router.get("/product/:id", getProduct);

router.post("/order", authorizeRoles(["user"]), createOrder);

export default router;