// Model registry. IDs below were returned by GET https://integrate.api.nvidia.com/v1/models
// for the configured API key. Being listed does NOT guarantee every model is deployed for chat
// on your account (e.g. some return 404) - use the "Test" button on the Models page.
// Descriptions/capabilities are inferred from model names/cards; they are not queried from the API.
// Categories with no entries (Image Generation, Reranking, Speech) can be filled with custom model IDs.

export const CATEGORIES = [
  'General AI',
  'Coding',
  'Reasoning',
  'Vision',
  'Image Generation',
  'Speech',
  'Embedding',
  'Reranking',
]

// capabilities: chat (chat/completions), vision (image input), reasoning, code, embeddings
const m = (id, name, category, description, caps) => ({
  id, name, category, description, capabilities: { chat: false, vision: false, reasoning: false, code: false, embeddings: false, image: false, ...caps }, custom: false,
})

export const DEFAULT_MODELS = [
  m('nvidia/nemotron-3.5-lightning-30b-a3b', 'Nemotron 3.5 Lightning 30B-A3B', 'General AI', 'Fast mixture-of-experts NVIDIA model for everyday chat and instruction following.', { chat: true }),
  m('nvidia/nemotron-3.5-bolt-e4b', 'Nemotron 3.5 Bolt E4B', 'General AI', 'Compact, low-latency NVIDIA model for quick responses.', { chat: true }),
  m('mistralai/mistral-large-4-1t-a52b', 'Mistral Large 4', 'General AI', 'Large Mistral mixture-of-experts model for general-purpose, high-quality chat.', { chat: true, code: true }),
  m('minimaxai/minimax-m3.1-flash', 'MiniMax M3.1 Flash', 'General AI', 'Fast general-purpose chat model from MiniMax.', { chat: true }),
  m('z-ai/glm-5.3-flash', 'GLM 5.3 Flash', 'General AI', 'Fast general-purpose model from Z.ai.', { chat: true }),
  m('thinkingmachines/inkling-2-small', 'Inkling 2 Small', 'General AI', 'Small general-purpose model from Thinking Machines.', { chat: true }),
  m('google/gemma-3-12b-it', 'Gemma 3 12B IT', 'General AI', 'Google Gemma 3 instruction-tuned model; the Gemma 3 family accepts image input.', { chat: true, vision: true }),
  m('google/gemma-3-4b-it', 'Gemma 3 4B IT', 'General AI', 'Small Google Gemma 3 instruction-tuned model; accepts image input.', { chat: true, vision: true }),
  m('poolside/laguna-xs-2.1', 'Laguna XS 2.1', 'Coding', 'Poolside model focused on software engineering tasks.', { chat: true, code: true }),
  m('bigcode/starcoder2-15b', 'StarCoder2 15B', 'Coding', 'BigCode code model; best for code completion rather than conversation.', { chat: true, code: true }),
  m('nvidia/nemotron-3-ultra-550b-a55b', 'Nemotron 3 Ultra 550B-A55B', 'Reasoning', 'NVIDIA flagship large model with step-by-step reasoning. Slower, highest quality.', { chat: true, reasoning: true, code: true }),
  m('moonshotai/kimi-k3.1-pro', 'Kimi K3.1 Pro', 'Reasoning', 'Moonshot AI model for long-form reasoning and agentic tasks.', { chat: true, reasoning: true, code: true }),
  m('stepfun-ai/step-5-preview', 'Step 5 Preview', 'Reasoning', 'StepFun preview model for reasoning-heavy tasks.', { chat: true, reasoning: true }),
  m('nvidia/nemotron-3.5-super-vl-120b-a12b', 'Nemotron 3.5 Super VL 120B', 'Vision', 'NVIDIA vision-language model for image understanding and document analysis.', { chat: true, vision: true, reasoning: true }),
  m('nvidia/nemotron-3-nano-omni-30b-a3b-reasoning', 'Nemotron 3 Nano Omni 30B', 'Vision', 'Multimodal reasoning model from NVIDIA (text + visual input).', { chat: true, vision: true, reasoning: true }),
  m('nvidia/cosmos-reason2-8b', 'Cosmos Reason 2 8B', 'Vision', 'NVIDIA vision-language reasoning model for physical-world scenes.', { chat: true, vision: true, reasoning: true }),
  // Verified by a live call to ai.api.nvidia.com/v1/genai (flux.1-dev/schnell/kontext endpoints returned 410 Gone).
  m('black-forest-labs/flux.2-klein-4b', 'FLUX.2 Klein 4B', 'Image Generation', 'Black Forest Labs text-to-image model. Use the "Create image" button in the chat box.', { image: true }),
  m('nvidia/riva-translate-4b-instruct-v2', 'Riva Translate 4B Instruct v2', 'Speech', 'NVIDIA Riva multilingual text translation model (not a general chat model).', { chat: true }),
  m('nvidia/nemotron-3.5-embed-1b', 'Nemotron 3.5 Embed 1B', 'Embedding', 'Text embedding model (use /embeddings, not chat).', { embeddings: true }),
  m('nvidia/nemotron-3.5-embed-8b', 'Nemotron 3.5 Embed 8B', 'Embedding', 'Larger text embedding model (use /embeddings, not chat).', { embeddings: true }),
  m('nvidia/llama-3.2-nv-embedqa-1b-v1', 'Llama 3.2 NV EmbedQA 1B', 'Embedding', 'Question-answering retrieval embedding model.', { embeddings: true }),
  m('nvidia/nv-embedqa-mistral-7b-v2', 'NV EmbedQA Mistral 7B v2', 'Embedding', 'Question-answering retrieval embedding model.', { embeddings: true }),
  m('nvidia/embed-qa-4', 'Embed QA 4', 'Embedding', 'Question-answering retrieval embedding model.', { embeddings: true }),
  m('snowflake/arctic-embed-l', 'Arctic Embed L', 'Embedding', 'Snowflake text embedding model.', { embeddings: true }),
]

export const DEFAULT_MODEL_ID = 'nvidia/nemotron-3.5-lightning-30b-a3b'
