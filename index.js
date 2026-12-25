import express from "express";
import OpenAI from "openai";
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";

const app = createMcpExpressApp();
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const accessToken = process.env.MCP_ACCESS_TOKEN;

app.post("/mcp", async (req, res) => {
  if (!accessToken || req.headers.authorization !== `Bearer ${accessToken}`) {
    return res.status(401).send("Unauthorized");
  }

  const server = new McpServer({
    name: "gopal-review-bridge",
    version: "1.0.0"
  });

  server.registerTool(
    "ask_gopal",
    {
      description: "Ask the AI reviewer to review a video package",
      inputSchema: {
        details: z.string()
      }
    },
    async ({ details }) => {
      const result = await openai.responses.create({
        model: "gpt-6.3-astra",
        instructions: "You are an honest YouTube content reviewer. Give concise, useful feedback.",
        input: details
      });

      return {
        content: [{ type: "text", text: result.output_text }]
      };
    }
  );

  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined
  });

  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});

app.listen(process.env.PORT || 3000);
