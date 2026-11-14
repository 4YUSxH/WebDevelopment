import { Router } from "express";
import agent from "../ai-agents/code.agent.js";

const agentRouter = Router();

agentRouter.post("/invoke", async (req, res) => {
  try {
    const { message } = req.body;
    const response = await agent.invoke({
      messages: [{ role: "user", content: message }],
    });
    res.status(200).json({ response });
  } catch (error) {
    console.error("Error invoking agent:", error);
    res.status(500).json({ error: error.message });
  }
});

export default agentRouter;
