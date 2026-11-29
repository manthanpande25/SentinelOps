
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

export const generateAIResponse = async (messages) => {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL;

  if (!apiKey || !model) {
    throw new Error("OpenRouter configuration is missing.");
  }

  try {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-Title": "SentinelOps"
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.2,
        max_tokens: 3000,
        response_format: {
          type: "json_object"
        }
      })
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const message =
        data?.error?.message ||
        `OpenRouter request failed with status ${response.status}`;

      console.error("OpenRouter API error:", {
        status: response.status,
        message
      });

      throw new Error(message);
    }

    const content = data?.choices?.[0]?.message?.content;

    if (!content || typeof content !== "string") {
      console.error("Invalid OpenRouter response:", data);
      throw new Error("OpenRouter returned an empty or invalid response.");
    }

    return {
      content,
      model: data.model || model
    };

  } catch (error) {
    console.error("AI Provider Error:", error.message);
    throw error;
  }
};
