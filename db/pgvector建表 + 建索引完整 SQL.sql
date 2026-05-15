-- 第一步：启用 pgvector 扩展
CREATE EXTENSION IF NOT EXISTS vector;

-- 第二步：创建向量表
CREATE TABLE IF NOT EXISTS knowledge_chunks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doc_id      TEXT NOT NULL,
  source      TEXT NOT NULL,
  category    TEXT NOT NULL DEFAULT 'general',
  chunk_index INTEGER NOT NULL DEFAULT 0,
  content     TEXT NOT NULL,
  embedding   vector(1024),         -- mxbai-embed-large 的维度
  created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_active   BOOLEAN NOT NULL DEFAULT TRUE
);

-- 第三步：建向量索引（HNSW，生产推荐）
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_embedding
ON knowledge_chunks
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- 第四步：建普通字段索引
CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_category
ON knowledge_chunks (category);

CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_doc_id
ON knowledge_chunks (doc_id);

CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_active
ON knowledge_chunks (is_active);