import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { generateResponse, getChatContext, executeConfirmation, type ChatMessage } from '@/lib/services/chat';
import { headers } from 'next/headers';

export async function POST(request: NextRequest) {
  headers();
  return withUser(request, async (userId) => {
    try {
      const body = await request.json();
      const { message, action, data, history } = body;

      // Get user context
      const context = await getChatContext(userId);

      if (action && data) {
        // Execute confirmation action
        const result = await executeConfirmation(action, data, userId);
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
  return withUser(request, async (userId) => {
    try {
      // Get chat history for user
      // For now, return empty - could store in database later
      return NextResponse.json({ messages: [] });
    } catch (error) {
      console.error('Chat history error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch chat history' },
        { status: 500 }
      );
    }
  });
}