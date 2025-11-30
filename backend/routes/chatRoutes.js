import express from "express";
import axios from "axios";
import Chat from "../models/Chat.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

// Create new chat (empty)
router.post("/new", authMiddleware, async (req, res) => {
  try {
    const chat = await Chat.create({
      user: req.user._id,
      title: req.body.title || "New Chat",
      messages: [],
    });
    res.json(chat);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// Get all chats for user
router.get("/all", authMiddleware, async (req, res) => {
  try {
    const chats = await Chat.find({ user: req.user._id }).sort({
      updatedAt: -1,
    });
    res.json(chats);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// Get single chat with messages
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.id);
    if (!chat || chat.user.toString() !== req.user._id.toString())
      return res.status(404).json({ error: "Not found" });
    res.json(chat);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// Post a message to chat -> call Groq -> save both messages
router.post("/:id/message", authMiddleware, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: "Missing content" });

    const chat = await Chat.findById(req.params.id);
    if (!chat || chat.user.toString() !== req.user._id.toString())
      return res.status(404).json({ error: "Chat not found" });

    // Save user message
    chat.messages.push({ role: "user", content });
    await chat.save();

    // Prepare prompt (optionally include last messages context)
    const prompt = content;

    // Call Groq
    const response = await axios.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "user", content: prompt }],
      },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
      }
    );

    const assistantReply =
      response.data?.choices?.[0]?.message?.content || "No reply";

    // Save assistant message
    chat.messages.push({ role: "assistant", content: assistantReply });
    chat.updatedAt = Date.now();
    await chat.save();

    res.json({ userMessage: content, assistantMessage: assistantReply });
  } catch (err) {
    console.error("Chat message error:", err.response?.data || err.message);
    res.status(500).json({ error: "Server error" });
  }
});

// Create ephemeral chat + message (alternative)
router.post("/message", authMiddleware, async (req, res) => {
  // similar to above, but creates chat if none provided; omitted for brevity
  res.status(501).json({ error: "Not implemented" });
});

export default router;
