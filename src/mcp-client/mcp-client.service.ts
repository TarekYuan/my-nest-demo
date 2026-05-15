// src/mcp-client/mcp-client.service.ts
// Direct MCP SDK client for the local MCP server

import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { CallToolResultSchema } from '@modelcontextprotocol/sdk/types.js'

function getSpawnEnv(): Record<string, string> {
  return Object.fromEntries(
    Object.entries(process.env).filter((entry): entry is [string, string] => entry[1] !== undefined),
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

@Injectable()
export class McpClientService implements OnModuleInit, OnModuleDestroy {
  private client: Client
  private transport: StdioClientTransport

  async onModuleInit() {
    this.client = new Client(
      { name: 'nestjs-mcp-client', version: '1.0.0' },
      { capabilities: {} },
    )

    this.transport = new StdioClientTransport({
      command: process.execPath,
      args: getMcpServerArgs(),
      env: getSpawnEnv(),
    })

    await this.client.connect(this.transport)
    console.log('MCP Client connected to MCP Server')
  }

  async listTools() {
    const response = await this.client.listTools()

    return response.tools.map(tool => ({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
    }))
  }

  async callTool(toolName: string, args: Record<string, unknown>) {
    const rawResponse = await this.client.callTool(
      {
        name: toolName,
        arguments: args,
      },
      CallToolResultSchema,
    )
    const response = CallToolResultSchema.parse(rawResponse)

    const textContent = response.content.find(content => content.type === 'text')
    const result = textContent && 'text' in textContent
      ? textContent.text
      : 'Tool returned no text content'

    return {
      tool: toolName,
      result,
      isError: response.isError ?? false,
    }
  }

  async onModuleDestroy() {
    await this.client.close()
    console.log('MCP Client disconnected')
  }
}
