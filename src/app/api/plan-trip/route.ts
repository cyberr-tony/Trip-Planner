import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { initializeTripPlan, tripPlannerGraph } from '@/lib/agent/tripPlannerGraph'
import { v4 as uuidv4 } from 'uuid'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { origin, destination, budget, currency, startDate, endDate, preferences } = body

    if (!destination || !budget || !startDate || !endDate) {
      return Response.json({ error: 'Missing required fields: destination, budget, startDate, endDate' }, { status: 400 })
    }

    const threadId = uuidv4()
    const initialState = initializeTripPlan({
      origin: origin || 'Unknown',
      destination,
      budget: String(budget),
      currency: currency || 'USD',
      startDate,
      endDate,
      preferences: preferences || 'General sightseeing, local culture, and good food',
    })

    // SSE stream
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        const send = (event: string, data: unknown) => {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`))
        }

        try {
          send('status', { message: '🧠 Initializing AI trip planner...', agent: 'system' })

          send('status', { message: '🔍 Researching hotels...', agent: 'hotelAgent' })
          send('status', { message: '✈️ Searching for flights...', agent: 'flightAgent' })
          send('status', { message: '🍽️ Finding best restaurants...', agent: 'restaurantAgent' })
          send('status', { message: '🎯 Discovering attractions...', agent: 'attractionAgent' })

          // Run the full graph end-to-end
          const result: any = await tripPlannerGraph.invoke(initialState)

          if (result?.draftItinerary) {
            send('draft_ready', {
              draft: result.draftItinerary,
              threadId,
            })
          }

          send('complete', { threadId })
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unknown error'
          send('error', { error: msg })
        } finally {
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    })
  } catch (error) {
    console.error('Plan trip error:', error)
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to plan trip' },
      { status: 500 }
    )
  }
}
