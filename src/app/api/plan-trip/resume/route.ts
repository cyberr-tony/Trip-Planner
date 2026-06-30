import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { initializeTripPlan, tripPlannerGraph } from '@/lib/agent/tripPlannerGraph'
import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { threadId, draft, action, feedback } = body

    if (!threadId) {
      return Response.json({ error: 'Missing threadId' }, { status: 400 })
    }

    if (action === 'approve') {
      // Parse draft itinerary to extract trip details
      let destination = 'Unknown'
      let budget = 0
      let currency = 'USD'
      let startDate = ''
      let endDate = ''
      let preferences = ''

      // Try to extract from the saved draft data (passed from frontend)
      const { destination: dest, budget: bud, currency: cur, startDate: sd, endDate: ed, preferences: pref } = body
      if (dest) destination = dest
      if (bud) budget = Number(bud)
      if (cur) currency = cur
      if (sd) startDate = sd
      if (ed) endDate = ed
      if (pref) preferences = pref

      const trip = await prisma.trip.create({
        data: {
          userId: session.user.id,
          destination,
          budget,
          currency,
          startDate,
          endDate,
          preferences,
          itinerary: typeof draft === 'string' ? draft : JSON.stringify(draft),
          status: 'FINALIZED',
        },
      })

      revalidatePath('/dashboard')
      return Response.json({ success: true, tripId: trip.id })
    }

    if (action === 'revise') {
      // Re-run the graph with the feedback injected as humanFeedback
      // Use the saved state from the frontend
      const { destination, budget: bud, currency: cur, startDate, endDate, preferences: pref } = body

      const initialState = initializeTripPlan({
        origin: body.origin || 'Unknown',
        destination: destination || 'Unknown',
        budget: String(bud || 0),
        currency: cur || 'USD',
        startDate: startDate || '',
        endDate: endDate || '',
        preferences: pref || '',
      })

      // Set the graph to focus on revision by marking research as done and injecting feedback
      const revisionState = {
        ...initialState,
        hotelData: body.hotelData || '',
        flightData: body.flightData || '',
        restaurantData: body.restaurantData || '',
        attractionData: body.attractionData || '',
        draftItinerary: draft || '',
        humanFeedback: feedback || '',
        researchComplete: true,
        draftReady: false,
      }

      const encoder = new TextEncoder()
      const stream = new ReadableStream({
        async start(controller) {
          const sendEvent = (event: string, data: Record<string, unknown>) => {
            controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`))
          }

          try {
            sendEvent('status', { message: 'Revising itinerary based on your feedback...', agent: 'system' })

            const result: any = await tripPlannerGraph.invoke(revisionState)

            if (result?.draftItinerary) {
              sendEvent('draft_ready', {
                draft: result.draftItinerary,
                threadId,
              })
            }

            sendEvent('complete', { threadId, message: 'Revision complete' })
          } catch (error) {
            const errMsg = error instanceof Error ? error.message : 'Unknown error'
            controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ error: errMsg })}\n\n`))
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
    }

    return Response.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error('Resume error:', error)
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to process request' },
      { status: 500 }
    )
  }
}
