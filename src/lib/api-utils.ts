import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { userService } from '@/lib/services';

// Default user ID for local-first app
export const DEFAULT_USER_ID = 'default-user';

export async function getDefaultUser() {
  let user = await prisma.user.findUnique({ where: { id: DEFAULT_USER_ID } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        id: DEFAULT_USER_ID,
        name: 'Athlete',
        email: 'athlete@forge.local',
        height: 180,
        weight: 82.5,
        activityLevel: 'active',
        goal: 'muscle_gain',
      },
    });
  }
  return user;
}

export function handleError(error: unknown) {
  console.error('API Error:', error);
  if (error instanceof Error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
  return NextResponse.json(
    { error: 'An unknown error occurred' },
    { status: 500 }
  );
}

export async function withUser<T>(
  request: NextRequest,
  handler: (userId: string) => Promise<NextResponse>
) {
  try {
    const user = await getDefaultUser();
    return handler(user.id);
  } catch (error) {
    return handleError(error);
  }
}