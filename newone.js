require("dotenv").config();
const axios = require("axios");
const { Langfuse } = require("langfuse");

const langfuse = new Langfuse({
  publicKey: process.env.LANGFUSE_PUBLIC_KEY,
  secretKey: process.env.LANGFUSE_SECRET_KEY,
  baseUrl: process.env.LANGFUSE_HOST
});

async function runOllama(prompt) {
  const trace = langfuse.trace({
    name: "ollama-chat",
    input: prompt,
    metadata: {
      model: "llama3.1",
      provider: "ollama",
    },
  });

  const start = Date.now();

  try {
    const response = await axios.post("http://localhost:11434/api/chat", {
      model: "llama3.1",
      messages: [{ role: "user", content: prompt }],
      stream: false,
    });

    const output =
      response.data?.message?.content ??
      JSON.stringify(response.data);

    const latency = Date.now() - start;

    trace.generation({
      name: "ollama-generation",
      input: prompt,
      output,
      model: "llama3.1",
      metadata: { latency },
    });

    trace.update({ output });

    await langfuse.flush();
    await langfuse.shutdownAsync(); // 🔥 IMPORTANT

    return output;
  } catch (err) {
    trace.event({
      name: "error",
      metadata: { message: err.message },
    });

    await langfuse.flush();
    await langfuse.shutdownAsync();

    throw err;
  }
}

runOllama("hii").then(console.log);