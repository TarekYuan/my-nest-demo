export const config = {
  ollama: {
    baseUrl: process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434',
    chatModel: process.env.OLLAMA_CHAT_MODEL ?? 'qwen3.5:0.8b',
    embedModel: process.env.OLLAMA_EMBED_MODEL ?? 'mxbai-embed-large',
    temperature: Number(process.env.OLLAMA_TEMPERATURE ?? 0.3),
  },
  chroma: {
    url: process.env.CHROMA_URL ?? 'http://localhost:8000',
    collectionName: process.env.CHROMA_COLLECTION ?? 'rag-knowledge-base',
  },
};
