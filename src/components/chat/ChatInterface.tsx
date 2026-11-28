'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Send, X, Edit, Trash2, Check, Loader2, Sparkles, Dumbbell, Utensils, Droplets, Footprints, Moon, Scale, Target, MessageSquare, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  type?: 'text' | 'confirmation' | 'exercise' | 'nutrition' | 'workout_summary' | 'progress_insight';
  metadata?: Record<string, unknown>;
  isStreaming?: boolean;
}

interface ConfirmationCardProps {
  title: string;
  data: Record<string, unknown>;
  actions: Array<{ label: string; action: string; data?: Record<string, unknown> }>;
  onAction: (action: string, data: Record<string, unknown>) => void;
  onCancel: () => void;
}

function ConfirmationCard({ title, data, actions, onAction, onCancel }: ConfirmationCardProps) {
  return (
    <div className="bg-accent-green-bg border border-accent-green-border rounded-xl p-4 mb-3 animate-slide-up">
      <div className="flex items-start justify-between mb-3">
        <h4 className="font-semibold text-accent-green flex items-center gap-2">
          <Sparkles className="w-4 h-4" />
          {title}
        </h4>
        <button
          onClick={onCancel}
          className="p-1 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors"
          aria-label="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="space-y-2 mb-3 text-sm text-text-secondary">
        {Object.entries(data).map(([key, value]) => (
          <div key={key} className="flex flex-col gap-1">
            <span className="font-medium text-text-primary capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
            <pre className="whitespace-pre-wrap text-text-secondary bg-bg-tertiary rounded-lg p-2 text-xs overflow-x-auto">{String(value)}</pre>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <button
            key={action.action}
            onClick={() => onAction(action.action, action.data || {})}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
              action.action.startsWith('confirm') || action.action.startsWith('cancel')
                ? 'bg-accent-green text-text-inverse hover:bg-accent-green/90'
                : 'bg-bg-tertiary text-text-primary hover:bg-border-primary'
            )}
          >
            {action.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function MessageBubble({ message, onConfirm, onEdit, onDelete, isEditing, onSaveEdit }: {
  message: ChatMessage;
  onConfirm?: (action: string, data: Record<string, unknown>) => void;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  isEditing?: string;
  onSaveEdit?: (id: string, content: string) => void;
}) {
  const [editContent, setEditContent] = useState(message.content);

  if (message.type === 'confirmation' && message.metadata?.parsedWorkout) {
    const parsed = message.metadata.parsedWorkout as {
      exerciseName: string;
      sets: Array<{ weight: number; reps: number; rir?: number; rpe?: number; isWarmup?: boolean }>;
      date: Date;
    };
    return (
      <ConfirmationCard
        title="Log Workout Set"
        data={{
          Exercise: parsed.exerciseName,
          Sets: parsed.sets.map((s, i) => `Set ${i + 1}: ${s.weight}kg × ${s.reps} reps${s.rir !== undefined ? ` (RIR ${s.rir})` : ''}${s.rpe !== undefined ? ` (RPE ${s.rpe})` : ''}`).join('\n'),
          Date: new Date(parsed.date).toLocaleDateString(),
        }}
        actions={[
          { label: 'Confirm & Log', action: 'confirm_workout', data: { parsedWorkout: parsed } },
          { label: 'Edit Details', action: 'edit_workout', data: { parsedWorkout: parsed } },
          { label: 'Cancel', action: 'cancel', data: {} },
        ]}
        onAction={onConfirm!}
        onCancel={() => onConfirm!('cancel', {})}
      />
    );
  }

  if (message.type === 'confirmation' && message.metadata?.parsedNutrition) {
    const parsed = message.metadata.parsedNutrition as {
      mealType: string;
      foods: Array<{ quantity: number; unit: string; name: string; calories: number; protein: number; carbs: number; fat: number }>;
    };
    const totalCalories = parsed.foods.reduce((sum, f) => sum + f.calories, 0);
    const totalProtein = parsed.foods.reduce((sum, f) => sum + f.protein, 0);
    const totalCarbs = parsed.foods.reduce((sum, f) => sum + f.carbs, 0);
    const totalFat = parsed.foods.reduce((sum, f) => sum + f.fat, 0);

    return (
      <ConfirmationCard
        title="Log Nutrition"
        data={{
          Meal: parsed.mealType.replace('_', ' '),
          Foods: parsed.foods.map(f => `${f.quantity}${f.unit} ${f.name} - ${f.calories} cal, ${f.protein}g P / ${f.carbs}g C / ${f.fat}g F`).join('\n'),
          Totals: `Total: ${totalCalories} cal | ${totalProtein.toFixed(1)}g P | ${totalCarbs.toFixed(1)}g C | ${totalFat.toFixed(1)}g F`,
        }}
        actions={[
          { label: 'Confirm & Log', action: 'confirm_nutrition', data: { parsedNutrition: parsed } },
          { label: 'Edit Quantities', action: 'edit_nutrition', data: { parsedNutrition: parsed } },
          { label: 'Cancel', action: 'cancel', data: {} },
        ]}
        onAction={onConfirm!}
        onCancel={() => onConfirm!('cancel', {})}
      />
    );
  }

  if (message.type === 'confirmation' && message.metadata?.waterAmount) {
    const waterAmount = message.metadata.waterAmount as number;
    return (
      <ConfirmationCard
        title="Log Water"
        data={{ Amount: `${waterAmount.toFixed(2)}L` }}
        actions={[
          { label: 'Confirm', action: 'confirm_water', data: { amount: waterAmount } },
          { label: 'Cancel', action: 'cancel', data: {} },
        ]}
        onAction={onConfirm!}
        onCancel={() => onConfirm!('cancel', {})}
      />
    );
  }

  if (message.type === 'confirmation' && message.metadata?.steps) {
    const steps = message.metadata.steps as number;
    return (
      <ConfirmationCard
        title="Log Steps"
        data={{ Steps: steps.toLocaleString() }}
        actions={[
          { label: 'Confirm', action: 'confirm_steps', data: { steps } },
          { label: 'Cancel', action: 'cancel', data: {} },
        ]}
        onAction={onConfirm!}
        onCancel={() => onConfirm!('cancel', {})}
      />
    );
  }

  if (message.type === 'confirmation' && message.metadata?.weight) {
    const weight = message.metadata.weight as number;
    return (
      <ConfirmationCard
        title="Log Weight"
        data={{ Weight: `${weight.toFixed(1)}kg` }}
        actions={[
          { label: 'Confirm', action: 'confirm_weight', data: { weight } },
          { label: 'Cancel', action: 'cancel', data: {} },
        ]}
        onAction={onConfirm!}
        onCancel={() => onConfirm!('cancel', {})}
      />
    );
  }

  const isOwn = message.role === 'user';
  const isCurrentEdit = isEditing === message.id;

  return (
    <div className={cn('flex gap-3 mb-4 animate-fade-in', isOwn && 'flex-row-reverse')}>
      <div className={cn(
        'flex-1 max-w-[85%]',
        isOwn ? 'items-end' : 'items-start'
      )}>
        {!isOwn && (
          <div className="w-8 h-8 rounded-full bg-accent-green-bg flex items-center justify-center mr-2 flex-shrink-0">
            <Dumbbell className="w-4 h-4 text-accent-green" />
          </div>
        )}
        <div className={cn(
          'relative rounded-2xl px-4 py-3',
          isOwn
            ? 'bg-accent-green text-text-inverse rounded-tr-none'
            : 'bg-bg-secondary border border-border-primary rounded-tl-none'
        )}>
          {isCurrentEdit ? (
            <div className="flex flex-col gap-2">
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="w-full min-h-[60px] p-2 bg-bg-tertiary border border-border-primary rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-green resize-none"
                rows={3}
              />
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => onSaveEdit!(message.id, editContent)}
                  className="px-3 py-1 bg-accent-green text-text-inverse rounded-lg text-sm hover:bg-accent-green/90"
                >
                  Save
                </button>
                <button
                  onClick={() => onEdit!(message.id)}
                  className="px-3 py-1 bg-bg-tertiary text-text-primary rounded-lg text-sm hover:bg-border-primary"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="whitespace-pre-wrap text-sm">{message.content}</div>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs text-text-muted">{new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                {isOwn && (
                  <div className="flex items-center gap-1 ml-auto">
                    <button
                      onClick={() => onEdit!(message.id)}
                      className="p-1 text-text-muted hover:text-text-primary transition-colors"
                      aria-label="Edit message"
                    >
                      <Edit className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => onDelete!(message.id)}
                      className="p-1 text-text-muted hover:text-red-500 transition-colors"
                      aria-label="Delete message"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      {isOwn && (
        <div className="w-8 h-8 rounded-full bg-accent-blue-bg flex items-center justify-center ml-2 flex-shrink-0">
          <MessageSquare className="w-4 h-4 text-accent-blue" />
        </div>
      )}
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex gap-3 mb-4 animate-fade-in">
      <div className="w-8 h-8 rounded-full bg-accent-green-bg flex items-center justify-center flex-shrink-0">
        <Dumbbell className="w-4 h-4 text-accent-green" />
      </div>
      <div className="bg-bg-secondary border border-border-primary rounded-2xl rounded-tl-none px-4 py-3">
        <div className="flex gap-1 items-center h-6">
          <span className="w-2 h-2 bg-accent-green rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-2 h-2 bg-accent-green rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-2 h-2 bg-accent-green rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  );
}

function SuggestedPrompts({ onSelect }: { onSelect: (prompt: string) => void }) {
  const prompts = [
    { label: 'Log workout', prompt: 'I did bench press 60kg for 3 sets of 10', icon: Dumbbell },
    { label: 'Log food', prompt: 'I ate 200g chicken and 150g rice for lunch', icon: Utensils },
    { label: 'Log water', prompt: 'I drank 500ml water', icon: Droplets },
    { label: 'Exercise help', prompt: 'How do I do a proper deadlift?', icon: Target },
    { label: 'Progress check', prompt: 'What should I progress on this week?', icon: Sparkles },
    { label: 'Recovery', prompt: 'How is my recovery looking?', icon: Moon },
  ];

  return (
    <div className="flex flex-wrap gap-2 mb-4">
      {prompts.map((p) => (
        <button
          key={p.label}
          onClick={() => onSelect(p.prompt)}
          className="flex items-center gap-2 px-3 py-2 bg-bg-secondary border border-border-primary rounded-xl text-sm text-text-secondary hover:border-accent-green hover:text-text-primary transition-all duration-200"
        >
          <p.icon className="w-4 h-4" />
          <span>{p.label}</span>
        </button>
      ))}
    </div>
  );
}

export function ChatInterface() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: currentInput, history: messages }),
      });

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.message,
        timestamp: new Date(),
        type: data.type,
        metadata: data.metadata,
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date(),
        type: 'text',
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirm = async (action: string, data: Record<string, unknown>) => {
    if (action === 'cancel') {
      // Remove the confirmation message
      setMessages(prev => prev.slice(0, -1));
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, data }),
      });

      const result = await response.json();

      if (result.success) {
        // Replace the confirmation message with success message
        setMessages(prev => [
          ...prev.slice(0, -1),
          {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: result.message,
            timestamp: new Date(),
            type: 'text',
          }
        ]);
      } else {
        // Show error but keep confirmation card
        const errorMessage: ChatMessage = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: result.message,
          timestamp: new Date(),
          type: 'text',
        };
        setMessages(prev => [...prev, errorMessage]);
      }
    } catch (error) {
      console.error('Confirmation error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (id: string) => {
    setEditingId(id);
  };

  const handleSaveEdit = (id: string, content: string) => {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, content } : m));
    setEditingId(null);
  };

  const handleDelete = (id: string) => {
    setMessages(prev => prev.filter(m => m.id !== id));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestedPrompt = (prompt: string) => {
    setInput(prompt);
    textareaRef.current?.focus();
  };

  const handleClearHistory = () => {
    if (confirm('Clear all chat history? This cannot be undone.')) {
      setMessages([]);
    }
  };

  return (
    <div className="flex flex-col h-full bg-bg-primary">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border-primary bg-bg-secondary">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-green-bg flex items-center justify-center">
            <Dumbbell className="w-5 h-5 text-accent-green" />
          </div>
          <div>
            <h2 className="font-bold text-text-primary">FORGE Assistant</h2>
            <p className="text-xs text-text-muted">Local AI • No API keys • Private</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleClearHistory}
            className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors"
            title="Clear chat history"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2" role="log" aria-live="polite">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <div className="w-16 h-16 rounded-2xl bg-accent-green-bg flex items-center justify-center mb-4">
              <Sparkles className="w-8 h-8 text-accent-green" />
            </div>
            <h3 className="text-lg font-semibold text-text-primary mb-2">Start a conversation</h3>
            <p className="text-text-muted max-w-xs">
              Ask me to log workouts, track nutrition, check progress, or get exercise guidance — all using natural language.
            </p>
            <SuggestedPrompts onSelect={handleSuggestedPrompt} />
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            onConfirm={handleConfirm}
            onEdit={handleEdit}
            onDelete={handleDelete}
            isEditing={editingId ?? undefined}
            onSaveEdit={handleSaveEdit}
          />
        ))}

        {isLoading && <TypingIndicator />}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-border-primary bg-bg-secondary">
        <div className="flex items-end gap-3">
          <div className="relative flex-1">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask me anything... (Shift+Enter for new line)"
              className="w-full min-h-[48px] max-h-32 px-4 py-3 bg-bg-tertiary border border-border-primary rounded-xl text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-accent-green resize-none transition-all"
              rows={1}
              disabled={isLoading}
            />
            {input && (
              <div className="absolute bottom-10 right-2 flex gap-1">
                <span className="text-xs text-text-muted bg-bg-secondary px-2 py-1 rounded">
                  Enter to send • Shift+Enter for new line
                </span>
              </div>
            )}
          </div>
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className={cn(
              'p-3 rounded-xl transition-all duration-200 flex-shrink-0',
              'bg-accent-green text-text-inverse hover:bg-accent-green/90 active:scale-95',
              (!input.trim() || isLoading) && 'opacity-50 cursor-not-allowed'
            )}
            aria-label="Send message"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>

        {messages.length > 0 && (
          <SuggestedPrompts onSelect={handleSuggestedPrompt} />
        )}
      </div>
    </div>
  );
}