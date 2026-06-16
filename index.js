require("dotenv").config();
const bedrock = require("bedrock-protocol");

console.log("Bot starting...");

const client = bedrock.createClient({
  host: process.env.SERVER_HOST,
  port: Number(process.env.SERVER_PORT),
  username: process.env.BOT_USERNAME,
  offline: false,
});

let runtimeEntityId = 0n;
let swingLoop = null;
let chatLoop = null;

// Save our runtime entity ID when the game starts
client.on("start_game", (packet) => {
  console.log("Entered the world.");

  if (packet.runtime_entity_id !== undefined) {
    runtimeEntityId = BigInt(packet.runtime_entity_id);
    console.log("Runtime Entity ID:", runtimeEntityId.toString());
  } else {
    console.log("start_game packet:", packet);
  }
});

client.on("spawn", () => {
  console.log("Spawned.");
});

client.on("join", () => {
  console.log("Joined server.");

  if (swingLoop) {
    clearInterval(swingLoop);
  }

  swingLoop = setInterval(() => {
    if (runtimeEntityId === 0n) {
      console.log("Runtime entity ID not available yet.");
      return;
    }

    try {
      client.queue("animate", {
        action_id: "swing_arm",
        runtime_entity_id: runtimeEntityId,
        data: 0,
        has_swing_source: false,
      });

      console.log("Sent swing_arm animation.");
    } catch (err) {
      console.error("Failed to send animation:", err);
    }
  }, 30000);

chatLoop = setInterval(() => {
  client.queue("text", {
    type: "chat",
    needs_translation: false,
    source_name: "",
    message: "p",
    xuid: "",
    platform_chat_id: "",
    filtered_message: ""
  });

  console.log("Sent anti-AFK chat message");
}, 20 * 60 * 1000); // every 20 minutes

});

client.on("move_player", (packet) => {
  console.log("Position:", packet.position);
});

client.on("text", (packet) => {
  console.log("Chat:", packet);
});

client.on("disconnect", (reason) => {
  console.log("Disconnected:", reason);

  if (swingLoop) {
    clearInterval(swingLoop);
  }

  if (chatLoop) {
    clearInterval(chatLoop);
  }

  console.log("Restarting in 5 seconds...");
  setTimeout(() => {
    process.exit(1); // Railway will restart the service
  }, 5000);
});

client.on("error", (err) => {
  console.error("Client error:", err);

  console.log("Restarting in 5 seconds...");
  setTimeout(() => {
    process.exit(1);
  }, 5000);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught exception:", err);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled rejection:", reason);
  process.exit(1);
});