import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { measurementService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withUser(request, async (userId) => {
    const { searchParams } = new URL(request.url);
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const stats = searchParams.get('stats');
    const type = searchParams.get('type'); // weight, bodyFat

    if (stats === 'weight') {
      const data = await measurementService.getWeightStats(userId, startDate ? new Date(startDate) : undefined, endDate ? new Date(endDate) : undefined);
      return NextResponse.json(data);
    }

    if (stats === 'bodyFat') {
      const data = await measurementService.getBodyFatStats(userId, startDate ? new Date(startDate) : undefined, endDate ? new Date(endDate) : undefined);
      return NextResponse.json(data);
    }

    if (type === 'rollingAvg') {
      const days = searchParams.get('days') ? parseInt(searchParams.get('days')!) : 7;
      const data = await measurementService.getWeightRollingAverage(userId, days);
      return NextResponse.json({ rollingAvg: data });
    }

    const measurements = await measurementService.getAll(userId, {
      take: limit,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    });
    return NextResponse.json(measurements);
  });
}

export async function POST(request: NextRequest) {
  return withUser(request, async (userId) => {
    try {
      const body = await request.json();
      const measurement = await measurementService.create(userId, body);
      return NextResponse.json(measurement, { status: 201 });
    } catch (error) {
      console.error('Error creating measurement:', error);
      return NextResponse.json({ error: 'Failed to create measurement' }, { status: 500 });
    }
  });
}