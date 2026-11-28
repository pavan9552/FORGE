import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { nutritionService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withProfile(request, async () => {
    const categories = await nutritionService.getCategories();
    return NextResponse.json(categories);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async () => {
    try {
      const body = await request.json();
      const category = await nutritionService.createCategory(body);
      return NextResponse.json(category, { status: 201 });
    } catch (error) {
      console.error('Error creating food category:', error);
      return NextResponse.json({ error: 'Failed to create food category' }, { status: 500 });
    }
  });
}