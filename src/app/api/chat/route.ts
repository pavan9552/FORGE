import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withProfile } from '@/lib/api-utils';
import { generateResponse, getChatContext, executeConfirmation, type ChatMessage } from '@/lib/services/chat';
import { headers } from 'next/headers';

export async function POST(request: NextRequest) {
  headers();
  return withProfile(request, async (profileId) => {
    try {
      const body = await request.json();
      const { message, action, data } = body;

      // Get profile context
      const context = await getChatContext(profileId);

      if (action && data) {
        // Execute confirmation action
        const result = await executeConfirmation(action, data, profileId);

        // Handle edit actions that return data for UI editing
        if (result.type === 'edit_full_workout' || result.type === 'correction_confirm') {
          return NextResponse.json({
            success: result.success,
            message: result.message,
            type: result.type,
            metadata: result.metadata
          });
        }

        return NextResponse.json({ success: result.success, message: result.message });
      }

      // Generate AI response
      const response = await generateResponse(message, context);

      return NextResponse.json(response);
    } catch (error) {
      console.error('Chat error:', error);
      return NextResponse.json(
        { error: 'Failed to process chat message' },
        { status: 500 }
      );
    }
  });
}

export async function GET(request: NextRequest) {
  headers();
  return withProfile(request, async (profileId) => {
    try {
      // Get chat history for profile
      const messages = await prisma.chatMessage.findMany({
        where: { profileId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
      return NextResponse.json({ messages });
    } catch (error) {
      console.error('Chat history error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch chat history' },
        { status: 500 }
      );
    }
  });
}