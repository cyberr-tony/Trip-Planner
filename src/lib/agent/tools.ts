import { TavilySearch } from '@langchain/tavily'
import { DynamicStructuredTool } from '@langchain/core/tools'
import { z } from 'zod'

let _tavilyTool: TavilySearch | null = null

function getTavilyTool(): TavilySearch | null {
  if (_tavilyTool) return _tavilyTool
  const apiKey = process.env.TAVILY_API_KEY
  if (!apiKey) return null
  _tavilyTool = new TavilySearch({
    tavilyApiKey: apiKey,
    maxResults: 5,
  })
  return _tavilyTool
}

export const searchTool = new DynamicStructuredTool({
  name: 'web_search',
  description: 'Search the web for current information. Requires TAVILY_API_KEY to be set.',
  schema: z.object({
    query: z.string().describe('The search query'),
  }),
  func: async ({ query }) => {
    const tool = getTavilyTool()
    if (!tool) {
      return 'Tavily API key not configured. Please set TAVILY_API_KEY environment variable.'
    }
    const result = await tool.invoke({ query })
    return typeof result === 'string' ? result : JSON.stringify(result)
  },
})

export { getTavilyTool }
