import express from "express";
import dotenv from "dotenv";
import { router } from "./routes/router";

dotenv.config();
const app = express();

app.use(express.json());
app.use(express.static("public"));

app.use((err: any, req: any, res: any, next: any) => {
  console.error(err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

app.use("/api/v1", router);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
