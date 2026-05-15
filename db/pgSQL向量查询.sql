-- Step 1：确认扩展
SELECT * FROM pg_extension WHERE extname = 'vector';

-- Step 2：建表
CREATE TABLE demo_vectors (
  id SERIAL PRIMARY KEY,
  content TEXT NOT NULL,
  category TEXT,
  embedding vector(3),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Step 3：插入数据
INSERT INTO demo_vectors (content, category, embedding) VALUES
  ('Vue3 是渐进式 JavaScript 框架', '前端技术', '[0.1, 0.8, 0.3]'),
  ('React 是 Facebook 开发的 UI 库', '前端技术', '[0.2, 0.7, 0.4]'),
  ('NestJS 是 Node.js 后端框架', '后端技术', '[0.9, 0.1, 0.2]'),
  ('PostgreSQL 是开源关系型数据库', '数据库', '[0.5, 0.2, 0.9]'),
  ('pgvector 支持向量相似度检索', '数据库', '[0.6, 0.1, 0.8]');

-- Step 4：普通查询
SELECT id, content, category FROM demo_vectors;

-- Step 5：相似度检索（核心演示）
SELECT id, content, category,
       1 - (embedding <=> '[0.15, 0.75, 0.35]') AS similarity
FROM demo_vectors
ORDER BY embedding <=> '[0.15, 0.75, 0.35]'
LIMIT 3;

-- Step 6：混合查询（向量 + 普通字段过滤）
SELECT id, content, category,
       1 - (embedding <=> '[0.55, 0.15, 0.85]') AS similarity
FROM demo_vectors
WHERE category = '数据库'
ORDER BY embedding <=> '[0.55, 0.15, 0.85]'
LIMIT 3;

-- Step 7：更新数据
UPDATE demo_vectors
SET content = 'Vue3 引入了 Composition API，性能大幅提升',
    embedding = '[0.08, 0.85, 0.25]'
WHERE id = 1;

-- Step 8：删除数据
DELETE FROM demo_vectors WHERE id = 5;

-- Step 9：清空表
TRUNCATE TABLE demo_vectors;

-- Step 10：删除表
DROP TABLE IF EXISTS demo_vectors;