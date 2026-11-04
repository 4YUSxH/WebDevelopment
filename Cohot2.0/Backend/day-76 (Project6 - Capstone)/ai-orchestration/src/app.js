import express from "express";
import morgan from "morgan";

const app = express();

app.use(morgan("dev"));
app.use(express.json());

app.use("/api/ai/healthz", (req, res) => {
  res.status(200).json({ status: "ok" });
});

export default app;
