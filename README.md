

# my-nest-demo

基于 NestJS 的 Node.js 后端应用脚手架。

## 技术栈

- **框架**: NestJS v11
- **语言**: TypeScript
- **ORM**: Prisma 7
- **数据库**: PostgreSQL 18
- **包管理器**: pnpm
- **容器**: Docker

## 项目特性

- 模块化架构设计
- 完整的 TypeScript 类型支持
- Prisma 7 现代化 ORM
- RESTful API 标准规范
- Docker Compose 一键部署

## 快速开始

### 环境要求

- Node.js >= 20.x
- pnpm >= 8.x
- Docker（可选）

### 本地开发

```bash
# 安装依赖
pnpm install

# 配置环境变量
# 创建 .env 文件，参考 .env.docker

# 执行数据库迁移
npx prisma migrate dev

# 启动开发服务器
pnpm run start:dev
```

### Docker 部署

```bash
# 启动所有服务
docker-compose up --build -d

# 访问应用
# http://localhost:3000
```

## 目录结构

```
src/
├── main.ts              # 应用入口
├── app.module.ts       # 根模块
├── prisma/              # 数据库服务
├── user/                # 用户模块
├── post/                # 文章模块
└── order/               # 订单模块
```

## API 接口

### 用户模块

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/user/create` | 创建用户 |
| GET | `/user/list` | 用户列表 |
| GET | `/user/:id` | 用户详情 |
| PUT | `/user/:id` | 更新用户 |
| DELETE | `/user/:id` | 删除用户 |

## 测试

```bash
# 单元测试
pnpm run test

# 端到端测试
pnpm run test:e2e
```

## 许可证

MIT