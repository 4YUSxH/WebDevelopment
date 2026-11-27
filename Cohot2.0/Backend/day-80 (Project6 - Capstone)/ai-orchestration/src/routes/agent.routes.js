import { Router } from "express";
import agent from "../ai-agents/code.agent.js";

const agentRouter = Router();

agentRouter.post("/invoke", async (req, res) => {
  try {
    const { message, projectId } = req.body;

    // SSE headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    // Writer function
    const writer = (text) => {
      res.write(`data: ${text}\n\n`);
    };

    const response = await agent.stream(
      {
        messages: [{ role: "user", content: message }],
      },
      {
        context: { projectId, writer },
        streamMode: "custom",
      },
    );

    for await (const chunk of response) {
      console.log(chunk);
    }

    res.end();

  } catch (error) {
    console.error("Error invoking agent:", error);

    if (res.headersSent) {
      res.end();
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

export default agentRouter;