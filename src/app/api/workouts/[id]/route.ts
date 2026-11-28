import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { workoutService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const workout = await workoutService.getById(id);
    if (!workout || workout.profileId !== profileId) {
      return NextResponse.json({ error: 'Workout not found' }, { status: 404 });
    }
    return NextResponse.json(workout);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const body = await request.json();
    const { exercises, ...workoutData } = body;

    const workout = await prisma.workout.findUnique({ where: { id } });
    if (!workout || workout.profileId !== profileId) {
      return NextResponse.json({ error: 'Workout not found' }, { status: 404 });
    }

    // Update workout
    await prisma.workout.update({
      where: { id },
      data: workoutData,
    });

    // Replace exercises if provided
    if (exercises) {
      await prisma.workoutExercise.deleteMany({ where: { workoutId: id } });
      await prisma.workoutExercise.createMany({
        data: exercises.map((ex: any, index: number) => ({
          workoutId: id,
          order: ex.order ?? index + 1,
          sets: ex.sets,
          reps: ex.reps,
          weight: ex.weight,
          restTime: ex.restTime,
          rir: ex.rir,
          rpe: ex.rpe,
          notes: ex.notes,
          exerciseId: ex.exerciseId,
        })),
      });
    }

    const updated = await workoutService.getById(id);
    return NextResponse.json(updated);
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const workout = await prisma.workout.findUnique({ where: { id } });
    if (!workout || workout.profileId !== profileId) {
      return NextResponse.json({ error: 'Workout not found' }, { status: 404 });
    }

    await workoutService.delete(id);
    return NextResponse.json({ success: true });
  });
}