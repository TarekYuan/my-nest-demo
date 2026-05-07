# my-nest-demo 项目架构文档

## 一、项目概述

本项目是一个基于 **NestJS v11** 框架的 Node.js 后端应用脚手架，使用 **TypeScript** 编写，集成 **Prisma 7** ORM 和 **PostgreSQL 18** 数据库，并支持 **Docker** 容器化部署。

### 技术栈

| 组件 | 版本 | 说明 |
|------|------|------|
| 框架 | NestJS v11 | Node.js 企业级框架 |
| 语言 | TypeScript 5.7 | 类型安全的 JavaScript 超集 |
| 运行时 | Node.js 20 | JavaScript 运行时 |
| ORM | Prisma 7 | 下一代数据库 ORM |
| 数据库 | PostgreSQL 18 | 开源关系型数据库 |
| 包管理器 | pnpm | 高性能包管理器 |
| HTTP 平台 | Express | Web 服务器 |
| 容器 | Docker | 容器化部署 |
| 反向代理 | Nginx | HTTP 反向代理 |

### 项目特性

- ✅ **模块化架构**: 基于 NestJS 模块系统，代码组织清晰
- ✅ **TypeScript**: 完整的类型支持，减少运行时错误
- ✅ **Prisma 7**: 现代化 ORM，支持类型安全的数据库操作
- ✅ **PostgreSQL**: 强大的关系型数据库，支持复杂查询
- ✅ **Docker Compose**: 一键启动完整的开发环境
- ✅ **RESTful API**: 标准的 REST API 设计规范

---

## 二、系统架构

### 2.1 整体架构图

```
┌─────────────────────────────────────────────────────────────────────┐
│                        外部请求入口                                  │
└───────────────────────────┬─────────────────────────────────────────┘
                            │ HTTP
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        Nginx (反向代理)                             │
│   - 端口: 80 (HTTP) / 443 (HTTPS)                                  │
│   - 转发请求到 NestJS 应用                                          │
└───────────────────────────┬─────────────────────────────────────────┘
                            │ HTTP
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        NestJS 应用                                  │
│   - 端口: 3000                                                     │
│   - 模块: AppModule, UserModule, PostModule, OrderModule           │
│   - 控制器: UserController, PostController, OrderController        │
│   - 服务: UserService, PostService, OrderService, PrismaService    │
└───────────────────────────┬─────────────────────────────────────────┘
                            │ Prisma 7 + PostgreSQL Adapter
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     PostgreSQL 18 数据库                            │
│   - 端口: 5432 (内部) / 5433 (外部映射)                            │
│   - 数据库: nest-demo                                              │
│   - 用户: postgres                                                 │
└─────────────────────────────────────────────────────────────────────┘
```

### 2.2 模块架构

```
AppModule (根模块)
    │
    ├── PrismaModule      → PrismaService (数据库连接)
    │
    ├── UserModule        → UserController + UserService
    │                           │
    │                           └── 处理用户 CRUD 操作
    │
    ├── PostModule        → PostController + PostService
    │                           │
    │                           └── 处理文章 CRUD 操作
    │
    └── OrderModule       → OrderController + OrderService
                                │
                                └── 处理订单相关操作
```

### 2.3 数据流向

```
HTTP 请求
    │
    ▼
Controller (控制器)
    │ 接收请求，参数验证
    ▼
Service (服务层)
    │ 业务逻辑处理
    ▼
PrismaService
    │ 数据库操作
    ▼
PostgreSQL 数据库
```

---

## 三、项目目录结构

```
my-nest-demo/
├── src/                          # 源代码目录
│   ├── main.ts                   # 应用入口文件
│   ├── app.module.ts             # 根模块
│   ├── app.controller.ts         # 根控制器
│   ├── app.service.ts            # 根服务
│   ├── prisma/                   # Prisma 数据库服务
│   │   ├── prisma.module.ts
│   │   └── prisma.service.ts
│   ├── user/                     # 用户模块
│   │   ├── user.controller.ts
│   │   ├── user.service.ts
│   │   ├── user.module.ts
│   │   ├── user.ts               # 用户类型定义
│   │   └── dto/                  # 数据传输对象
│   │       ├── create-user.dto.ts
│   │       ├── update-user.dto.ts
│   │       └── query-user.dto.ts
│   ├── post/                     # 文章模块
│   │   ├── post.controller.ts
│   │   ├── post.service.ts
│   │   ├── post.module.ts
│   │   └── dto/
│   │       ├── create-post.dto.ts
│   │       └── update-post.dto.ts
│   ├── order/                    # 订单模块
│   │   ├── order.controller.ts
│   │   ├── order.service.ts
│   │   └── order.module.ts
│   └── generated/                # Prisma 生成的代码（自动生成）
│       └── prisma/
├── prisma/                       # Prisma 配置
│   ├── schema.prisma             # 数据库模型定义
│   ├── migrations/               # 数据库迁移文件
│   └── schema.prisma
├── nginx/                        # Nginx 配置
│   └── nginx.conf
├── test/                         # 测试目录
│   ├── app.e2e-spec.ts
│   └── jest-e2e.json
├── .dockerignore
├── .env.docker                   # Docker 环境变量
├── Dockerfile                    # NestJS 应用 Dockerfile
├── docker-compose.yml            # Docker Compose 配置
├── package.json
├── prisma.config.ts              # Prisma 7 配置文件
├── tsconfig.json
├── tsconfig.build.json
└── nest-cli.json
```

---

## 四、核心模块说明

### 4.1 Prisma 数据库服务

**文件**: `src/prisma/prisma.service.ts`

**功能**: 封装 Prisma 7 数据库连接，实现模块生命周期管理。

**Prisma 7 重大变化**:
- 不再从 `@prisma/client` 直接导入，而是从生成的路径导入
- 必须引入 Driver Adapter（如 `@prisma/adapter-pg`）
- 需要手动创建连接池并传递给 PrismaClient

```typescript
// Prisma 7 初始化流程
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
super({ adapter });  // 必须传递 adapter
```

### 4.2 用户模块

**文件**: `src/user/`

| 文件 | 说明 |
|------|------|
| `user.controller.ts` | REST API 控制器，处理 HTTP 请求 |
| `user.service.ts` | 业务逻辑服务，封装数据库操作 |
| `user.module.ts` | 模块定义，注册控制器和服务 |
| `dto/*.ts` | 数据传输对象，用于请求参数验证 |

**API 接口**:

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/user/create` | 创建用户 |
| GET | `/user/list` | 分页查询用户列表 |
| GET | `/user/:id` | 查询单个用户 |
| PUT | `/user/:id` | 更新用户信息 |
| DELETE | `/user/:id` | 删除用户 |

### 4.3 文章模块

**文件**: `src/post/`

**功能**: 文章的 CRUD 操作，支持按作者查询、发布状态管理。

### 4.4 订单模块

**文件**: `src/order/`

**功能**: 订单相关业务逻辑（示例模块）。

---

## 五、数据库模型

### 5.1 模型关系

```
User (用户)
    │
    ├── id: Int (主键)
    ├── email: String (唯一)
    ├── name: String
    ├── password: String
    ├── role: String (默认: 'user')
    └── posts: Post[] (一对多关系)

Post (文章)
    │
    ├── id: Int (主键)
    ├── title: String
    ├── content: String
    ├── published: Boolean (默认: false)
    ├── authorId: Int (外键)
    └── author: User (一对一关系)
```

### 5.2 Prisma Schema 配置

**文件**: `prisma/schema.prisma`

```prisma
generator client {
  provider     = "prisma-client"
  output       = "../src/generated/prisma"  # Prisma 7 必须指定输出路径
  moduleFormat = "cjs"                      # NestJS 需要 CommonJS 格式
}

datasource db {
  provider = "postgresql"
}
```

**注意**: Prisma 7 中数据库连接 URL 不再写在 schema.prisma 中，而是在 `prisma.config.ts` 中配置。

---

## 六、安装与运行

### 6.1 环境要求

| 依赖 | 版本 | 说明 |
|------|------|------|
| Node.js | >= 20.x | JavaScript 运行时 |
| pnpm | >= 8.x | 包管理器 |
| Docker | >= 24.x | 容器运行时（可选，用于容器化部署） |
| Docker Compose | >= 2.x | 容器编排工具（可选） |

### 6.2 本地开发环境

#### 步骤 1: 安装依赖

```bash
# 使用 pnpm 安装依赖
pnpm install

# 安装 Prisma CLI（如果全局未安装）
pnpm add -D prisma
```

#### 步骤 2: 配置环境变量

创建 `.env` 文件：

```env
# PostgreSQL 配置
POSTGRES_USER=postgres
POSTGRES_PASSWORD=root
POSTGRES_DB=nest-demo
DATABASE_URL="postgresql://postgres:root@localhost:5432/nest-demo?schema=public"

# NestJS 配置
NODE_ENV=development
PORT=3000
```

#### 步骤 3: 启动 PostgreSQL（本地安装方式）

```bash
# 使用 Homebrew (macOS)
brew services start postgresql

# 使用 systemd (Linux)
sudo systemctl start postgresql

# 使用 Docker（推荐，无需本地安装）
docker run -d \
  --name postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=root \
  -e POSTGRES_DB=nest-demo \
  -p 5432:5432 \
  postgres:18-alpine
```

#### 步骤 4: 执行数据库迁移

```bash
# 创建并应用迁移
npx prisma migrate dev

# 或只应用已有迁移（生产环境）
npx prisma migrate deploy
```

#### 步骤 5: 启动开发服务器

```bash
# 开发模式（热重载）
pnpm run start:dev

# 生产模式
pnpm run build
pnpm run start:prod
```

### 6.3 Docker 容器化部署

#### 步骤 1: 确保 Docker 已安装

```bash
# 检查 Docker 版本
docker --version
docker-compose --version
```

#### 步骤 2: 使用 Docker Compose 启动

```bash
# 进入项目目录
cd my-nest-demo

# 构建并启动所有服务（首次启动）
docker-compose up --build -d

# 后续启动（无需重新构建）
docker-compose up -d

# 停止服务
docker-compose down

# 停止并删除数据卷
docker-compose down -v
```

#### 步骤 3: 执行数据库迁移（首次启动）

```bash
# 在运行的容器中执行迁移
docker exec nestjs_app npx prisma migrate deploy
```

#### 步骤 4: 访问服务

| 服务 | 地址 | 说明 |
|------|------|------|
| NestJS API | http://localhost:3000 | 直接访问应用 |
| Nginx | http://localhost:80 | 通过反向代理访问 |
| PostgreSQL | localhost:5433 | 数据库外部端口 |

#### Docker Compose 服务说明

**docker-compose.yml** 包含三个服务：

1. **postgres** - PostgreSQL 18 数据库
   - 端口映射: `5433:5432`
   - 数据卷: `postgres_data`（持久化存储）
   - 健康检查: 确保数据库就绪后再启动应用

2. **nestjs** - NestJS 应用
   - 端口映射: `3000:3000`
   - 依赖: 等待 PostgreSQL 健康检查通过
   - 环境变量: 从 `.env.docker` 读取

3. **nginx** - 反向代理
   - 端口映射: `80:80`, `443:443`
   - 配置文件: `./nginx/nginx.conf`
   - 依赖: 等待 NestJS 启动

### 6.4 Docker 相关命令

```bash
# 查看运行中的容器
docker-compose ps

# 查看应用日志
docker-compose logs nestjs_app

# 查看实时日志
docker-compose logs -f nestjs_app

# 进入 NestJS 容器
docker exec -it nestjs_app /bin/sh

# 重新构建镜像
docker-compose build nestjs

# 重启单个服务
docker-compose restart nestjs

# 查看镜像大小
docker images | grep my-nest-demo

# 删除未使用的镜像
docker image prune
```

---

## 七、数据库操作

### 7.1 Prisma 命令

```bash
# 初始化 Prisma（首次使用）
npx prisma init

# 创建新迁移
npx prisma migrate dev --name init

# 应用迁移到数据库
npx prisma migrate deploy

# 生成 Prisma Client
npx prisma generate

# 打开 Prisma Studio（可视化数据库工具）
npx prisma studio

# 查看数据库状态
npx prisma status

# 查看迁移历史
npx prisma migrate history
```

### 7.2 Prisma 7 配置

**文件**: `prisma.config.ts`

```typescript
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env.DATABASE_URL as string,
  },
});
```

---

## 八、测试

### 8.1 运行测试

```bash
# 单元测试
pnpm run test

# 单元测试（监听模式）
pnpm run test:watch

# 测试覆盖率
pnpm run test:cov

# 端到端测试
pnpm run test:e2e
```

### 8.2 测试配置

- **单元测试**: 使用 Jest，匹配 `*.spec.ts` 文件
- **端到端测试**: 使用 Jest + Supertest，匹配 `*.e2e-spec.ts` 文件
- **测试环境**: Node.js 环境

---

## 九、代码质量

### 9.1 代码检查

```bash
# ESLint 检查
pnpm run lint

# 自动修复 ESLint 错误
pnpm run lint --fix

# Prettier 格式化
pnpm run format
```

### 9.2 配置文件

- **ESLint**: `eslint.config.mjs`（Flat Config 格式）
- **Prettier**: `.prettierrc`
- **TypeScript**: `tsconfig.json`, `tsconfig.build.json`

---

## 十、部署建议

### 10.1 开发环境

```bash
# 使用 Docker Compose
docker-compose up -d

# 或本地运行
pnpm run start:dev
```

### 10.2 生产环境

```bash
# 构建生产镜像
docker-compose -f docker-compose.prod.yml up --build -d

# 或手动构建
pnpm run build
pnpm run start:prod
```

### 10.3 环境变量

生产环境应设置以下环境变量：

| 变量 | 说明 |
|------|------|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | 数据库连接字符串 |
| `PORT` | 应用端口（默认 3000） |

---

## 十一、附录

### 11.1 常用端口

| 服务 | 端口 | 说明 |
|------|------|------|
| NestJS | 3000 | 应用端口 |
| PostgreSQL | 5432 | 数据库默认端口 |
| PostgreSQL (外部) | 5433 | Docker 映射端口 |
| Nginx | 80 | HTTP 端口 |
| Nginx | 443 | HTTPS 端口 |
| Prisma Studio | 5555 | 数据库可视化工具 |

### 11.2 故障排除

**问题 1**: PostgreSQL 18 启动失败

```bash
# 错误信息: "there appears to be PostgreSQL data in /var/lib/postgresql/data"
# 解决方案: 修改 docker-compose.yml 中的数据卷挂载路径
volumes:
  - postgres_data:/var/lib/postgresql  # 移除 /data
```

**问题 2**: NestJS 应用找不到 `main.js`

```bash
# 错误信息: "Cannot find module '/app/dist/main.js'"
# 解决方案: 检查 Dockerfile 中的启动命令
CMD ["node", "dist/src/main.js"]  # 注意路径是 dist/src/main.js
```

**问题 3**: 数据库表不存在

```bash
# 错误信息: "The table `public.users` does not exist"
# 解决方案: 执行数据库迁移
docker exec nestjs_app npx prisma migrate deploy
```

---

## 十二、项目维护

### 12.1 更新依赖

```bash
# 更新所有依赖
pnpm update

# 更新特定依赖
pnpm update @nestjs/core @prisma/client

# 更新 Prisma CLI
pnpm update prisma --dev
```

### 12.2 添加新模块

```bash
# 使用 NestJS CLI 创建新模块
pnpm exec nest generate module <module-name>
pnpm exec nest generate controller <module-name>
pnpm exec nest generate service <module-name>
```

---

*项目版本: v0.0.1*  
*最后更新: 2026-05-07*