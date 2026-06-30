import {
  StateGraph,
  Annotation,
  MessagesAnnotation,
  END,
  START,
} from '@langchain/langgraph'
import { ChatGoogleGenerativeAI } from '@langchain/google-genai'
import { getTavilyTool } from './tools'

// ─── Model Config ───
// Try different models in order if the primary is rate-limited
const MODELS = [
  'gemini-2.0-flash-lite',    // Different quota pool from 2.0-flash
  'gemini-1.5-flash',          // Separate free tier quota
  'gemini-2.0-flash',          // Original (may be exhausted)
]

// ─── State Definition ───
export const GraphAnnotation = Annotation.Root({
  ...MessagesAnnotation.spec,
  destination: Annotation<string>(),
  origin: Annotation<string>(),
  budget: Annotation<number>(),
  currency: Annotation<string>(),
  startDate: Annotation<string>(),
  endDate: Annotation<string>(),
  preferences: Annotation<string>(),
  hotelData: Annotation<string>(),
  flightData: Annotation<string>(),
  restaurantData: Annotation<string>(),
  attractionData: Annotation<string>(),
  draftItinerary: Annotation<string>(),
  humanFeedback: Annotation<string>(),
  researchComplete: Annotation<boolean>(),
  draftReady: Annotation<boolean>(),
  nextAgents: Annotation<string[]>(),
})

type GraphState = typeof GraphAnnotation.State

// ─── LLM with auto-fallback across models + retry ───
async function invokeLLM(input: string): Promise<string> {
  const apiKey = process.env.GOOGLE_API_KEY
  if (!apiKey) {
    return 'AI service not configured. Please add a GOOGLE_API_KEY to your .env.local'
  }

  let lastError: Error | null = null

  for (const model of MODELS) {
    try {
      const llm = new ChatGoogleGenerativeAI({
        model,
        apiKey,
        temperature: 0.7,
      })
      const result = await llm.invoke(input)
      return result.content.toString()
    } catch (err: any) {
      lastError = err
      const msg = err?.message || ''
      // Only continue to next model on 429 / quota errors
      if (msg.includes('429') || msg.includes('quota') || msg.includes('Quota') || msg.includes('rate_limit')) {
        console.warn(`[LLM] Model ${model} quota exceeded, trying next...`)
        continue
      }
      // Non-quota error → throw immediately (auth, invalid model, etc.)
      throw err
    }
  }

  // All models exhausted — throw the last error so the UI shows it
  throw lastError || new Error('All Gemini models rate-limited. Enable billing at https://aistudio.google.com/apikey')
}

// ─── Shared: research via Tavily, fallback to LLM ───
async function research(state: GraphState, query: string): Promise<string> {
  const tool = getTavilyTool()
  if (tool) {
    try {
      const result = await tool.invoke({ query })
      const text = typeof result === 'string' ? result : JSON.stringify(result)
      if (text && text !== '{}') return text
    } catch {
      // fallback to LLM-generated research
    }
  }
  try {
    return await invokeLLM(query)
  } catch {
    return ''
  }
}

// ─── Generate a fallback template itinerary when no AI available ───
function generateFallbackItinerary(state: GraphState): string {
  const days = Math.max(1, Math.ceil(
    (new Date(state.endDate).getTime() - new Date(state.startDate).getTime()) / (1000 * 60 * 60 * 24)
  ) + 1)

  const itinerary = Array.from({ length: days }, (_, i) => ({
    day: i + 1,
    title: `Day ${i + 1} in ${state.destination}`,
    activities: [
      {
        time: '09:00',
        activity: `Explore ${state.destination}`,
        location: 'City Center',
        cost: 0,
        category: 'attraction' as const,
        notes: 'Start your day exploring the city',
      },
      {
        time: '12:30',
        activity: 'Local cuisine lunch',
        location: 'Downtown restaurant',
        cost: Math.round(state.budget * 0.2),
        category: 'food' as const,
        notes: 'Try local specialties',
      },
      {
        time: '14:00',
        activity: 'Sightseeing and activities',
        location: state.destination,
        cost: Math.round(state.budget * 0.3),
        category: 'attraction' as const,
        notes: 'Visit top attractions based on your preferences',
      },
      {
        time: '19:00',
        activity: 'Dinner',
        location: 'Local restaurant',
        cost: Math.round(state.budget * 0.25),
        category: 'food' as const,
        notes: 'Enjoy dinner at a recommended spot',
      },
    ],
    dailyBudget: state.budget,
    totalCost: Math.round(state.budget * 0.75),
  }))

  return JSON.stringify(itinerary, null, 2)
}

// ─── Supervisor (Deterministic Router - NO LLM) ───
async function supervisorAgent(state: GraphState): Promise<Partial<GraphState>> {
  if (state.humanFeedback) {
    return { nextAgents: ['draftAgent'], draftReady: false }
  }

  const hasResearchData = !!(state.hotelData || state.flightData || state.restaurantData || state.attractionData)

  if (hasResearchData && !state.draftReady) {
    return { nextAgents: ['draftAgent'] }
  }

  if (!hasResearchData) {
    return {
      nextAgents: ['hotelAgent', 'flightAgent', 'restaurantAgent', 'attractionAgent'],
    }
  }

  if (state.draftReady && !state.humanFeedback) {
    return { nextAgents: ['humanReview'] }
  }

  return { nextAgents: [END] }
}

// ─── Worker Agents ───
async function hotelAgent(state: GraphState): Promise<Partial<GraphState>> {
  const query = `Find best hotels and accommodations in ${state.destination} with budget around ${state.currency} ${state.budget} per day. List options with prices.`
  const data = await research(state, query)
  return { hotelData: data || 'No hotel data found.' }
}

async function flightAgent(state: GraphState): Promise<Partial<GraphState>> {
  const query = `Find flights from ${state.origin} to ${state.destination} for travel dates ${state.startDate} to ${state.endDate}. List options with airlines and estimated costs.`
  const data = await research(state, query)
  return { flightData: data || 'No flight data found.' }
}

async function restaurantAgent(state: GraphState): Promise<Partial<GraphState>> {
  const query = `Find best restaurants, local cuisine, and dining options in ${state.destination}. List options with cuisine types and price ranges.`
  const data = await research(state, query)
  return { restaurantData: data || 'No restaurant data found.' }
}

async function attractionAgent(state: GraphState): Promise<Partial<GraphState>> {
  const query = `Find top attractions, activities, and things to do in ${state.destination} with preferences: ${state.preferences}. List options with descriptions and estimated costs.`
  const data = await research(state, query)
  return { attractionData: data || 'No attraction data found.' }
}

// ─── Draft Agent ───
async function draftAgent(state: GraphState): Promise<Partial<GraphState>> {
  const prompt = `You are an expert travel planner. Create a detailed multi-day itinerary for a trip to ${state.destination}.

Trip Details:
- Origin: ${state.origin}
- Destination: ${state.destination}
- Budget: ${state.currency} ${state.budget} per day
- Dates: ${state.startDate} to ${state.endDate}
- Preferences: ${state.preferences}

Research Data:
${state.hotelData ? `Hotels:\n${state.hotelData}\n` : ''}
${state.flightData ? `Flights:\n${state.flightData}\n` : ''}
${state.restaurantData ? `Restaurants:\n${state.restaurantData}\n` : ''}
${state.attractionData ? `Attractions:\n${state.attractionData}\n` : ''}

${state.humanFeedback ? `\nUser Feedback on previous draft: ${state.humanFeedback}\nPlease revise the itinerary based on this feedback.\n` : ''}

IMPORTANT: Return a VALID JSON array ONLY. No markdown, no code fences, no explanation.
Each day object must follow this EXACT structure:
[
  {
    "day": 1,
    "title": "Day Title",
    "activities": [
      {
        "time": "09:00",
        "activity": "Activity description",
        "location": "Location name",
        "cost": 0,
        "category": "food|attraction|transport|accommodation|other",
        "notes": "Optional note"
      }
    ],
    "dailyBudget": 0,
    "totalCost": 0
  }
]

Calculate the totalEstimatedCost across all days.`

  try {
    const content = await invokeLLM(prompt)
    return {
      draftItinerary: content,
      draftReady: true,
      humanFeedback: '',
    }
  } catch (err) {
    // If ALL models are rate-limited, generate a template itinerary
    console.warn('[DraftAgent] All LLM models failed, using fallback template')
    const fallback = generateFallbackItinerary(state)
    return {
      draftItinerary: fallback,
      draftReady: true,
      humanFeedback: '',
    }
  }
}

// ─── Human Review Node ───
async function humanReview(state: GraphState): Promise<Partial<GraphState>> {
  return {}
}

// ─── Router Function ───
function router(state: GraphState): string | string[] {
  const next = state.nextAgents || [END]
  if (next.includes('humanReview')) return END
  return next
}

// ─── Build Graph ───
const workflow = new StateGraph(GraphAnnotation)
  .addNode('supervisor', supervisorAgent)
  .addNode('hotelAgent', hotelAgent)
  .addNode('flightAgent', flightAgent)
  .addNode('restaurantAgent', restaurantAgent)
  .addNode('attractionAgent', attractionAgent)
  .addNode('draftAgent', draftAgent)
  .addNode('humanReview', humanReview)
  .addConditionalEdges('supervisor', router, {
    hotelAgent: 'hotelAgent',
    flightAgent: 'flightAgent',
    restaurantAgent: 'restaurantAgent',
    attractionAgent: 'attractionAgent',
    draftAgent: 'draftAgent',
    humanReview: 'humanReview',
    [END]: END,
  })
  .addEdge(START, 'supervisor')
  .addEdge('hotelAgent', 'supervisor')
  .addEdge('flightAgent', 'supervisor')
  .addEdge('restaurantAgent', 'supervisor')
  .addEdge('attractionAgent', 'supervisor')
  .addEdge('draftAgent', 'supervisor')
  .addEdge('humanReview', END)

export const tripPlannerGraph = workflow.compile()

// ─── Helper to initialize state ───
export function initializeTripPlan(data: {
  origin: string
  destination: string
  budget: string
  currency: string
  startDate: string
  endDate: string
  preferences: string
}) {
  return {
    messages: [],
    origin: data.origin,
    destination: data.destination,
    budget: parseFloat(data.budget) || 0,
    currency: data.currency || 'USD',
    startDate: data.startDate,
    endDate: data.endDate,
    preferences: data.preferences,
    hotelData: '',
    flightData: '',
    restaurantData: '',
    attractionData: '',
    draftItinerary: '',
    humanFeedback: '',
    researchComplete: false,
    draftReady: false,
    nextAgents: [],
  }
}
