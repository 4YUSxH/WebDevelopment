import "dotenv/config";
import app from "./src/app.js";

app.listen(3000, () => {
  console.log("Notification service is running on port 3000");
})