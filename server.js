
require("dotenv").config();

const express = require("express");
const multer = require("multer");

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

app.use(express.static("public"));

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    apiKeyConfigured: Boolean(process.env.DEEPSEEK_API_KEY)
  });
});

app.post("/api/solve", upload.single("image"), async (req, res) => {
  try {
    const key = process.env.DEEPSEEK_API_KEY;
    if (!key) {
      return res.status(500).json({ error: "Не задан API-ключ DeepSeek" });
    }

    const task = req.body.task || "";
    if (!task.trim() && !req.file) {
      return res.status(400).json({ error: "Добавь задание или фотографию" });
    }

    const messages = [{
      role: "user",
      content: task || "Помоги разобраться с заданием на изображении."
    }];

    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${key}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages,
        temperature: 0.3
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "Ошибка DeepSeek API"
      });
    }

    res.json({
      answer: data.choices?.[0]?.message?.content || "Пустой ответ"
    });
  } catch (error) {
    res.status(500).json({ error: error.message || "Ошибка сервера" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server started on port ${PORT}`);
});
