import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const trips = await prisma.trip.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
    })

    return Response.json({ trips })
  } catch (error) {
    console.error('Fetch trips error:', error)
    return Response.json(
      { error: 'Failed to fetch trips' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const tripId = searchParams.get('id')

    if (!tripId) {
      return Response.json({ error: 'Missing trip id' }, { status: 400 })
    }

    const trip = await prisma.trip.findUnique({ where: { id: tripId } })
    if (!trip || trip.userId !== session.user.id) {
      return Response.json({ error: 'Trip not found' }, { status: 404 })
    }

    await prisma.trip.delete({ where: { id: tripId } })
    return Response.json({ success: true })
  } catch (error) {
    console.error('Delete trip error:', error)
    return Response.json(
      { error: 'Failed to delete trip' },
      { status: 500 }
    )
  }
}
