import axios from "axios";

export const askAI = async (req, res) => {
  try {
    const { prompt } = req.body;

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

    res.json({ reply: response.data.choices[0].message.content });
  } catch (error) {
    console.log("GROQ ERROR:", error.response?.data || error.message);
    res.status(500).json({ error: "AI Request Failed" });
  }
};
