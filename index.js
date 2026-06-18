const bedrock = require("bedrock-protocol");

console.log("Bot starting...");

let client = null;
let runtimeEntityId = 0n;

let swingLoop = null;
let chatLoop = null;

function clearLoops() {
  if (swingLoop) {
    clearInterval(swingLoop);
    swingLoop = null;
  }

  if (chatLoop) {
    clearInterval(chatLoop);
    chatLoop = null;
  }
}

function reconnect() {
  console.log("Reconnecting in 10 seconds...");

  clearLoops();

  setTimeout(() => {
    startBot();
  }, 10000);
}

function startBot() {
  runtimeEntityId = 0n;

  console.log("Creating client...");

  client = bedrock.createClient({
    host: process.env.SERVER_HOST,
    port: Number(process.env.SERVER_PORT),
    username: process.env.BOT_USERNAME,
    offline: false,
  });

  client.on("start_game", (packet) => {
    console.log("Entered the world.");

    if (packet.runtime_entity_id !== undefined) {
      runtimeEntityId = BigInt(packet.runtime_entity_id);
      console.log(
        "Runtime Entity ID:",
        runtimeEntityId.toString()
      );
    }
  });

  client.on("spawn", () => {
    console.log("Spawned.");
  });

  client.on("join", () => {
    console.log("Joined server.");

    clearLoops();

    // Swing arm every 30 seconds
    swingLoop = setInterval(() => {
      if (runtimeEntityId === 0n) {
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
        console.error("Swing error:", err);
      }
    }, 30000);

    // Send chat every 20 minutes
    chatLoop = setInterval(() => {
      try {
        client.queue("text", {
          type: "chat",
          needs_translation: false,
          source_name: "",
          message: "p",
          xuid: "",
          platform_chat_id: "",
          filtered_message: "",
        });

        console.log("Sent anti-AFK chat message.");
      } catch (err) {
        console.error("Chat error:", err);
      }
    }, 20 * 60 * 1000);
  });

  client.on("text", (packet) => {
    console.log("Chat:", packet);
  });

  client.on("disconnect", (reason) => {
    console.log("Disconnected:", reason);
    reconnect();
  });

  client.on("error", (err) => {
    console.error("Client error:", err);
    reconnect();
  });
}

process.on("uncaughtException", (err) => {
  console.error("Uncaught exception:", err);
  reconnect();
});

process.on("unhandledRejection", (err) => {
  console.error("Unhandled rejection:", err);
  reconnect();
});

startBot();
