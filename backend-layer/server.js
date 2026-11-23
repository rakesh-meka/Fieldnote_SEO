const dotenv = require("dotenv");
const path = require("path");
const { createApp } = require("./gateway");

dotenv.config({ path: path.join(__dirname, ".env") });

const app = createApp();

const PORT = process.env.PORT || 5000;
const AI_LAYER_URL = process.env.AI_LAYER_URL || "http://localhost:3000";

app.listen(PORT, "127.0.0.1", () => {
  console.log(`Backend server is running on http://localhost:${PORT}`);
  console.log(`Connected AI Layer URL: ${AI_LAYER_URL}`);
});
