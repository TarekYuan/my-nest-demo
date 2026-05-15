# my-nest-demo

基于 **NestJS v11** + **LangChain** + **Ollama** 的 AI 代理后端项目，集成 **Prisma 7** ORM 和 **PostgreSQL 18** 数据库，支持 **MCP（Model Context Protocol）** 工具调用。

## 技术栈

| 分类 | 技术 | 版本 | 说明 |
|------|------|------|------|
| 框架 | NestJS | v11 | Node.js 企业级框架 |
| 语言 | TypeScript | 5.7 | 类型安全的 JavaScript |
| ORM | Prisma | 7.x | 下一代数据库 ORM |
| 数据库 | PostgreSQL | 18 | 开源关系型数据库 |
| AI 框架 | LangChain | 0.3.x | LLM 应用开发框架 |
| LLM 运行时 | Ollama | - | 本地大模型运行时 |
| 向量数据库 | Chroma | 3.x | 开源向量数据库 |
| MCP SDK | @modelcontextprotocol/sdk | 1.29.x | 模型上下文协议 |
| 包管理器 | pnpm | 8.x | 高性能包管理器 |

## 项目架构

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         外部请求入口                                    │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ HTTP
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                          Nginx (可选)                                  │
│                     端口: 80 / 443                                     │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ HTTP
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        NestJS 应用 (端口: 3000)                         │
│                                                                         │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐     │
│  │   业务模块        │  │   LangChain 模块  │  │   MCP 模块       │     │
│  │  ├─ User         │  │  ├─ Models        │  │  ├─ MCP Server   │     │
│  │  ├─ Post         │  │  ├─ Prompts       │  │  ├─ MCP Client   │     │
│  │  └─ Order        │  │  ├─ Chains        │  │  └─ MCP Agent    │     │
│  └──────────────────┘  │  ├─ Agents        │  └──────────────────┘     │
│                        │  ├─ Memory        │                           │
│                        │  ├─ RAG           │                           │
│                        │  ├─ Function-Call │                           │
│                        │  └─ RAG-DB        │                           │
│                        └──────────────────┘                           │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ Prisma 7 + PostgreSQL Adapter
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     PostgreSQL 18 数据库 (端口: 5433)                   │
└─────────────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     Chroma 向量数据库 (端口: 8000)                      │
└─────────────────────────────────────────────────────────────────────────┘
```

## 模块说明

### 业务模块

| 模块 | 路径 | 功能 |
|------|------|------|
| User | `src/user/` | 用户 CRUD、角色管理 |
| Post | `src/post/` | 文章 CRUD、发布状态管理 |
| Order | `src/order/` | 订单管理 |

### LangChain 模块

| 模块 | 路径 | 功能 |
|------|------|------|
| Models | `src/models/` | Ollama 模型调用（基础聊天、流式输出） |
| Prompts | `src/prompts/` | 提示词模板管理 |
| Chains | `src/chains/` | 链式调用（LLM + Parser + Tools） |
| Agents | `src/agents/` | AI 代理（自动工具选择） |
| Memory | `src/memory/` | 会话记忆管理 |
| RAG | `src/rag/` | Chroma 向量库问答 |
| Function-Calling | `src/function-calling/` | 函数调用演示 |
| RAG-DB | `src/rag-db/` | 数据库驱动的 RAG |

### MCP 模块

| 模块 | 路径 | 功能 |
|------|------|------|
| MCP Server | `src/mcp-server/` | 工具注册与服务端（stdio 模式） |
| MCP Client | `src/mcp-client/` | MCP 客户端调用 |
| MCP Agent | `src/mcp-agent/` | MCP + LLM 智能代理 |

## MCP 工具列表

MCP Server 注册了以下工具：

| 工具名 | 描述 | 参数 |
|--------|------|------|
| `query_users` | 查询用户列表 | `name`(可选)、`role`(可选)、`limit`(可选) |
| `read_file` | 读取项目文件 | `path`(必填) |
| `write_file` | 写入文件（追加） | `path`(必填)、`content`(必填) |
| `get_weather` | 查询城市天气 | `city`(必填) |

## 快速开始

### 前置要求

- Docker >= 24.x
- Docker Compose >= 2.x
- Ollama（运行本地大模型）

### 启动 Ollama（必需）

```bash
# 启动 Ollama 服务
ollama serve

# 拉取模型（首次使用）
ollama pull qwen2:7b
ollama pull mxbai-embed-large
```

### 启动服务

```bash
# 进入项目目录
cd my-nest-demo

# 构建并启动所有服务
docker-compose up --build -d

# 查看服务状态
docker-compose ps
```

### 服务端口

| 服务 | 端口 | 说明 |
|------|------|------|
| NestJS | 3000 | 主应用 |
| PostgreSQL | 5433 | 数据库 |
| Chroma | 8000 | 向量数据库（需手动启动） |

### API 测试

```bash
# 健康检查
curl http://localhost:3000/api

# 获取 MCP 工具列表
curl http://localhost:3000/mcp-agent/tools

# AI 聊天
curl -X POST http://localhost:3000/models/basic \
  -H "Content-Type: application/json" \
  -d '{"message": "你好"}'

# RAG 问答
curl -X POST http://localhost:3000/rag/query \
  -H "Content-Type: application/json" \
  -d '{"question": "NestJS 是什么？"}'
```

## 本地开发

```bash
# 安装依赖
pnpm install

# 配置环境变量
cp .env.docker .env

# 启动开发服务器
pnpm run start:dev

# 启动 MCP 服务器（单独运行）
pnpm run start:mcp
```

## 配置说明

### .env.docker 关键配置

```env
# Ollama 配置
OLLAMA_BASE_URL=http://host.docker.internal:11434
OLLAMA_CHAT_MODEL=qwen2:7b
OLLAMA_EMBED_MODEL=mxbai-embed-large
OLLAMA_TEMPERATURE=0.1

# 数据库配置
POSTGRES_USER=postgres
POSTGRES_PASSWORD=root
POSTGRES_DB=nest-demo
DATABASE_URL=postgresql://postgres:root@postgres:5432/nest-demo

# Chroma 配置
CHROMA_URL=http://host.docker.internal:8000
CHROMA_COLLECTION_NAME=nest-demo
```

## 核心功能演示

### 1. AI 模型调用

```bash
# 基础聊天
curl -X POST http://localhost:3000/models/basic \
  -H "Content-Type: application/json" \
  -d '{"message": "解释什么是机器学习"}'

# 流式输出
curl -N http://localhost:3000/models/stream?message=介绍NestJS
```

### 2. MCP 智能代理

```bash
# 使用 MCP Agent 查询用户
curl -X POST http://localhost:3000/mcp-agent/run \
  -H "Content-Type: application/json" \
  -d '{"message": "查询所有管理员用户"}'

# 电商配送助手
curl -X POST http://localhost:3000/mcp-agent/shopping \
  -H "Content-Type: application/json" \
  -d '{"message": "查询用户张三的配送地址和北京天气"}'
```

### 3. RAG 知识库问答

```bash
# 加载文档到向量库
curl -X POST http://localhost:3000/rag/load \
  -H "Content-Type: application/json" \
  -d '[{"id": "doc1", "content": "NestJS 是一个用于构建高效、可扩展的 Node.js 服务端应用框架。", "source": "官方文档"}]'

# RAG 问答
curl -X POST http://localhost:3000/rag/query \
  -H "Content-Type: application/json" \
  -d '{"question": "NestJS 是什么？"}'
```

### 4. 函数调用

```bash
# 测试函数调用
curl -X POST http://localhost:3000/function-calling/calculate \
  -H "Content-Type: application/json" \
  -d '{"expression": "2 * (3 + 5)"}'
```

## Docker Compose 服务

```yaml
services:
  postgres:    # PostgreSQL 18 数据库
  nestjs:      # NestJS 主应用 (start:dev)
  mcp-server:  # MCP 服务器 (start:mcp)
  nginx:       # 反向代理 (可选，需 --profile proxy)
```

### 常用 Docker 命令

```bash
# 启动所有服务
docker-compose up -d

# 停止服务
docker-compose down

# 查看日志
docker-compose logs nestjs_app
docker-compose logs nestjs_mcp

# 进入容器
docker exec -it nestjs_app /bin/sh

# 重新构建
docker-compose build nestjs
```

## 项目目录结构

```
my-nest-demo/
├── src/
│   ├── main.ts                    # 应用入口
│   ├── app.module.ts              # 根模块
│   ├── config.ts                  # 配置文件
│   ├── prisma/                    # Prisma 数据库服务
│   ├── user/                      # 用户模块
│   ├── post/                      # 文章模块
│   ├── order/                     # 订单模块
│   ├── models/                    # Ollama 模型调用
│   ├── prompts/                   # 提示词管理
│   ├── chains/                    # 链式调用
│   ├── agents/                    # AI 代理
│   ├── memory/                    # 记忆管理
│   ├── rag/                       # RAG 问答
│   ├── function-calling/          # 函数调用
│   ├── rag-db/                    # RAG-DB
│   ├── mcp-server/                # MCP 服务器
│   │   ├── tools/                 # MCP 工具
│   │   │   ├── database.tool.ts   # 数据库工具
│   │   │   ├── file.tool.ts       # 文件工具
│   │   │   └── weather.tool.ts    # 天气工具
│   │   └── server.ts              # MCP 服务入口
│   ├── mcp-client/                # MCP 客户端
│   └── mcp-agent/                 # MCP 代理
├── prisma/                        # Prisma 配置
├── nginx/                         # Nginx 配置
├── docker-compose.yml             # Docker Compose
├── Dockerfile                     # Docker 构建
└── package.json                   # 依赖配置
```

## 开发命令

```bash
# 开发模式
pnpm run start:dev

# MCP 服务器
pnpm run start:mcp

# 构建生产版本
pnpm run build

# 测试
pnpm run test

# 代码检查
pnpm run lint
```

## 注意事项

1. **Ollama 必须在本地运行**，Docker 容器通过 `host.docker.internal` 访问
2. **Chroma 向量数据库**需手动启动：`docker run -p 8000:8000 chromadb/chroma`
3. **首次启动**需要等待数据库迁移完成
4. MCP Server 使用 stdio 模式与客户端通信，日志输出使用 `console.error`

## License

MIT