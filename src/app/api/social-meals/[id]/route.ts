import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { lifestyleService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const meal = await prisma.socialMeal.findUnique({ where: { id } });
    if (!meal || meal.profileId !== profileId) {
      return NextResponse.json({ error: 'Social meal not found' }, { status: 404 });
    }
    return NextResponse.json(meal);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const body = await request.json();
    const meal = await prisma.socialMeal.findUnique({ where: { id } });
    if (!meal || meal.profileId !== profileId) {
      return NextResponse.json({ error: 'Social meal not found' }, { status: 404 });
    }
    const updated = await lifestyleService.updateSocialMeal(id, body);
    return NextResponse.json(updated);
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const meal = await prisma.socialMeal.findUnique({ where: { id } });
    if (!meal || meal.profileId !== profileId) {
      return NextResponse.json({ error: 'Social meal not found' }, { status: 404 });
    }
    await lifestyleService.deleteSocialMeal(id);
    return NextResponse.json({ success: true });
  });
}