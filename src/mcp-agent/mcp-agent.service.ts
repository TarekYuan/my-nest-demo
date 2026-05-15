import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { ChatOllama, type ChatOllamaInput } from '@langchain/ollama'
import {
  AIMessage,
  HumanMessage,
  SystemMessage,
  ToolMessage,
} from '@langchain/core/messages'
import { tool, type StructuredToolInterface } from '@langchain/core/tools'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import {
  CallToolResultSchema,
  type CallToolResult,
} from '@modelcontextprotocol/sdk/types.js'
import { config } from '../config'

type OllamaThink = boolean | 'high' | 'medium' | 'low'
type McpToolDefinition = Awaited<ReturnType<Client['listTools']>>['tools'][number]

function getSpawnEnv(): Record<string, string> {
  return Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  )
}

function getMcpServerArgs(): string[] {
  if (process.env.MCP_SERVER_ENTRY) {
    return [process.env.MCP_SERVER_ENTRY]
  }

  if (process.env.NODE_ENV === 'production') {
    return ['dist/src/mcp-server/server.js']
  }

  return [require.resolve('ts-node/dist/bin.js'), 'src/mcp-server/server.ts']
}

function formatMcpResult(response: CallToolResult): string {
  const content = response.content
    .map((item) => {
      switch (item.type) {
        case 'text':
          return item.text
        case 'image':
          return `[image:${item.mimeType}]`
        case 'audio':
          return `[audio:${item.mimeType}]`
        case 'resource':
          return 'text' in item.resource
            ? item.resource.text
            : `[resource:${item.resource.uri}]`
        case 'resource_link':
          return `[resource:${item.name}:${item.uri}]`
        default:
          return JSON.stringify(item)
      }
    })
    .filter(Boolean)
    .join('\n')

  return content || 'Tool returned no content'
}

class ChatOllamaWithThink extends ChatOllama {
  private readonly think?: OllamaThink

  constructor(fields?: ChatOllamaInput & { think?: OllamaThink }) {
    const { think, ...chatFields } = fields ?? {}
    super(chatFields)
    this.think = think
  }

  override invocationParams(
    options?: Parameters<ChatOllama['invocationParams']>[0],
  ): ReturnType<ChatOllama['invocationParams']> {
    return {
      ...super.invocationParams(options),
      think: this.think,
    }
  }
}

@Injectable()
export class McpAgentService implements OnModuleInit, OnModuleDestroy {
  private readonly llm = new ChatOllamaWithThink({
    model: config.ollama.chatModel,
    baseUrl: config.ollama.baseUrl,
    temperature: 0.1,
    think: false,
    numPredict: 1024,
  })

  private mcpClient?: Client
  private mcpTools: StructuredToolInterface[] = []

  async onModuleInit() {
    this.mcpClient = new Client(
      { name: 'nestjs-demo-mcp-agent', version: '1.0.0' },
      { capabilities: {} },
    )

    const transport = new StdioClientTransport({
      command: process.execPath,
      args: getMcpServerArgs(),
      env: getSpawnEnv(),
    })

    await this.mcpClient.connect(transport)

    const { tools } = await this.mcpClient.listTools()
    this.mcpTools = tools.map((mcpTool) => this.toLangChainTool(mcpTool))

    console.log(
      `MCP Agent loaded ${this.mcpTools.length} tools: ${this.mcpTools
        .map((mcpTool) => mcpTool.name)
        .join(', ')}`,
    )
  }

  async listMcpTools() {
    return this.mcpTools.map((mcpTool) => ({
      name: mcpTool.name,
      description: mcpTool.description,
    }))
  }

  async runAgent(userMessage: string) {
    return this.runWithPrompt(
      userMessage,
      `你是一个智能助手，可以使用以下工具帮助用户：
- query_users：查询用户数据库
- read_file：读取项目文件
- write_file：写入项目文件
- get_weather：查询城市天气

根据用户的问题，选择合适的工具获取信息后回答。使用中文回答。`,
    )
  }

  async runShoppingAssistant(userMessage: string) {
    return this.runWithPrompt(
      userMessage,
      `你是「极速购」电商平台的智能配送助手。
你可以使用以下工具帮助用户：
- query_users：查询用户信息和收货地址
- get_weather：查询配送地区天气，判断是否适合配送
- read_file：读取产品说明书或配送政策文件

工作原则：
1. 先确认用户信息，再查配送地区天气
2. 雨天或恶劣天气提醒用户可能延迟
3. 基于实际情况给出配送预估
4. 回答简洁友好，使用中文`,
    )
  }

  async onModuleDestroy() {
    await this.mcpClient?.close()
  }

  private toLangChainTool(mcpTool: McpToolDefinition): StructuredToolInterface {
    return tool(
      async (args: Record<string, unknown>) => {
        if (!this.mcpClient) {
          throw new Error('MCP client is not initialized')
        }

        const rawResponse = await this.mcpClient.callTool(
          {
            name: mcpTool.name,
            arguments: args,
          },
          CallToolResultSchema,
        )
        const response = CallToolResultSchema.parse(rawResponse)
        const result = formatMcpResult(response)

        return response.isError ? `Tool error: ${result}` : result
      },
      {
        name: mcpTool.name,
        description: mcpTool.description ?? `${mcpTool.name} MCP tool`,
        schema: mcpTool.inputSchema,
      },
    )
  }

  private async runWithPrompt(userMessage: string, systemPrompt: string) {
    if (!this.mcpTools.length) {
      return { error: 'MCP tools are not initialized, please retry later' }
    }

    const llmWithTools = this.llm.bindTools(this.mcpTools)
    const toolMap = Object.fromEntries(
      this.mcpTools.map((mcpTool) => [mcpTool.name, mcpTool]),
    ) as Record<string, StructuredToolInterface>

    const messages: any[] = [
      new SystemMessage(systemPrompt),
      new HumanMessage(userMessage),
    ]
    const steps: string[] = []
    let roundCount = 0

    while (roundCount < 6) {
      roundCount++
      const response = await llmWithTools.invoke(messages)
      messages.push(response)

      if (!response.tool_calls?.length) {
        steps.push(`最终回答: ${response.content}`)
        break
      }

      for (const toolCall of response.tool_calls) {
        steps.push(
          `调用 MCP 工具: ${toolCall.name}(${JSON.stringify(toolCall.args)})`,
        )

        const toolFn = toolMap[toolCall.name]
        if (!toolFn) {
          const errMsg = `工具不存在: ${toolCall.name}`
          steps.push(`错误: ${errMsg}`)
          messages.push(
            new ToolMessage({
              content: errMsg,
              tool_call_id: toolCall.id ?? '',
            }),
          )
          continue
        }

        const toolResult = await toolFn.invoke(toolCall.args ?? {})
        steps.push(`工具结果: ${String(toolResult).slice(0, 300)}`)
        messages.push(
          new ToolMessage({
            content: String(toolResult),
            tool_call_id: toolCall.id ?? '',
          }),
        )
      }
    }

    const lastAI = [...messages].reverse().find((m) => m instanceof AIMessage)

    return {
      userMessage,
      steps,
      totalRounds: roundCount,
      answer: lastAI?.content ?? '抱歉，暂时无法处理您的请求',
    }
  }
}
