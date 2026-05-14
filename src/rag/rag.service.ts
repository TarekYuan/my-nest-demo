// src/rag/rag.service.ts
// 方案三：Chroma（独立向量数据库）

import { Injectable } from '@nestjs/common';
import {
  ChatOllama,
  OllamaEmbeddings,
  type ChatOllamaInput,
} from '@langchain/ollama';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { Document } from '@langchain/core/documents';
// Chroma 集成在 @langchain/community 里
import { Chroma } from '@langchain/community/vectorstores/chroma';
import { config } from '../config';

type OllamaThink = boolean | 'high' | 'medium' | 'low';

class ChatOllamaWithThink extends ChatOllama {
  private readonly think?: OllamaThink;

  constructor(fields?: ChatOllamaInput & { think?: OllamaThink }) {
    const { think, ...chatFields } = fields ?? {};
    super(chatFields);
    this.think = think;
  }

  override invocationParams(
    options?: Parameters<ChatOllama['invocationParams']>[0],
  ): ReturnType<ChatOllama['invocationParams']> {
    return {
      ...super.invocationParams(options),
      think: this.think,
    };
  }
}

@Injectable()
export class RagService {
  private llm = new ChatOllamaWithThink({
    model: config.ollama.chatModel,
    baseUrl: config.ollama.baseUrl,
    temperature: 0.1,
    think: false,
    numPredict: 1024,
  });

  private embeddings = new OllamaEmbeddings({
    model: config.ollama.embedModel, // mxbai-embed-large
    baseUrl: config.ollama.baseUrl,
  });

  // Chroma 服务配置
  private chromaConfig = {
    // Chroma 服务地址（Docker 启动默认是 localhost:8000）
    url: 'http://localhost:8000',
    // Collection 名称（类似数据库里的"表名"）
    collectionName: 'rag-knowledge-base',
  };

  private docCount = 0;

  // ── 加载文档到 Chroma ──────────────────────────────────
  async loadDocuments(
    documents: { id: string; content: string; source?: string }[],
  ) {
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 500,
      chunkOverlap: 50,
      separators: ['\n\n', '\n', '。', '！', '？', ' ', ''],
    });

    const allDocs: Document[] = [];
    for (const doc of documents) {
      const chunks = await splitter.createDocuments(
        [doc.content],
        [{ source: doc.source || doc.id, docId: doc.id }],
      );
      allDocs.push(...chunks);
    }

    // Chroma.fromDocuments：
    // 1. 连接 Chroma 服务（http://localhost:8000）
    // 2. 如果 collection 不存在，自动创建
    // 3. 向量化所有文档块并存入 Chroma
    await Chroma.fromDocuments(allDocs, this.embeddings, {
      collectionName: this.chromaConfig.collectionName,
      url: this.chromaConfig.url,
    });

    this.docCount += documents.length;

    return {
      success: true,
      originalDocs: documents.length,
      totalChunks: allDocs.length,
      message: `已将 ${documents.length} 篇文档（${allDocs.length} 个块）存入 Chroma`,
    };
  }

  // 获取 Chroma vectorStore 实例（用于检索）
  private async getVectorStore(): Promise<Chroma> {
    // 连接到已有的 collection（不会清空数据）
    return new Chroma(this.embeddings, {
      collectionName: this.chromaConfig.collectionName,
      url: this.chromaConfig.url,
    });
  }

  // ── 纯向量检索 ─────────────────────────────────────────
  async search(query: string, topK = 3) {
    const vectorStore = await this.getVectorStore();
    const results = await vectorStore.similaritySearchWithScore(query, topK);

    return {
      query,
      results: results.map(([doc, score]) => ({
        content: doc.pageContent,
        source: doc.metadata.source,
        score: parseFloat(score.toFixed(4)),
      })),
    };
  }

  // ── 完整 RAG 问答 ──────────────────────────────────────
  async query(question: string, topK = 3) {
    const vectorStore = await this.getVectorStore();
    const retrieved = await vectorStore.similaritySearchWithScore(
      question,
      topK,
    );

    if (!retrieved.length)
      return { question, answer: '知识库中没有找到相关内容', sources: [] };

    const context = retrieved
      .map(([doc], i) => `[${i + 1}] ${doc.pageContent}`)
      .join('\n\n');

    const prompt = ChatPromptTemplate.fromMessages([
      [
        'system',
        `你是知识库问答助手，严格基于参考资料回答。
规则：
1. 只根据参考资料内容回答，不能使用资料外的知识
2. 资料中没有相关信息，回答"知识库中暂无相关内容"
3. 回答简洁准确，使用中文

参考资料：
{context}`,
      ],
      ['human', '{question}'],
    ]);

    const chain = prompt.pipe(this.llm).pipe(new StringOutputParser());
    const answer = await chain.invoke({ context, question });

    return {
      question,
      answer,
      sources: retrieved.map(([doc, score]) => ({
        content: doc.pageContent,
        source: doc.metadata.source,
        score: parseFloat(score.toFixed(4)),
      })),
    };
  }

  async getStatus() {
    try {
      // 通过 Chroma REST API 查询 collection 信息
      const resp = await fetch(
        `${this.chromaConfig.url}/api/v2/collections/${this.chromaConfig.collectionName}`,
      );
      if (!resp.ok) {
        return {
          mode: 'Chroma',
          loaded: false,
          message: 'Collection 不存在，请先加载文档',
        };
      }
      const data: any = await resp.json();
      return {
        mode: 'Chroma',
        loaded: true,
        collection: this.chromaConfig.collectionName,
        chromaUrl: this.chromaConfig.url,
        count: data.count ?? '未知',
        message: `Chroma 向量库连接正常，Collection：${this.chromaConfig.collectionName}`,
      };
    } catch {
      return {
        mode: 'Chroma',
        loaded: false,
        message: `无法连接 Chroma 服务（${this.chromaConfig.url}），请确认服务已启动`,
      };
    }
  }

  async clearKnowledge() {
    try {
      // 通过 Chroma REST API 删除整个 collection
      await fetch(
        `${this.chromaConfig.url}/api/v2/collections/${this.chromaConfig.collectionName}`,
        { method: 'DELETE' },
      );
      this.docCount = 0;
      return {
        success: true,
        message: `已删除 Chroma Collection：${this.chromaConfig.collectionName}`,
      };
    } catch (e) {
      return { success: false, message: `清空失败：${e}` };
    }
  }
}
