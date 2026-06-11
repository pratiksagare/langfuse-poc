require("dotenv").config();

const { NodeSDK } = require("@opentelemetry/sdk-node");
const { LangfuseSpanProcessor } = require("@langfuse/otel");
const { AnthropicInstrumentation } = require("@arizeai/openinference-instrumentation-anthropic");
const Anthropic = require("@anthropic-ai/sdk");

// ✅ FIX 1: Langfuse credentials
const sdk = new NodeSDK({
  spanProcessors: [
    new LangfuseSpanProcessor({
      publicKey: process.env.LANGFUSE_PUBLIC_KEY,
      secretKey: process.env.LANGFUSE_SECRET_KEY,
      baseUrl: process.env.LANGFUSE_HOST || "http://localhost:3000",
    }),
  ],
});

sdk.start();

// ✅ FIX 2: Anthropic auth
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const instrumentation = new AnthropicInstrumentation();
instrumentation.manuallyInstrument(Anthropic);

async function run() {
  try {
    const message = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 100,
      messages: [
        { role: "user", content: "Hello Claude!" },
      ],
    });

    console.log(message.content);

  } catch (err) {
    console.error("Error:", err);
  } finally {
    await sdk.shutdown();
  }
}

run();