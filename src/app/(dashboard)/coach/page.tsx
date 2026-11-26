'use client';

import { motion } from 'framer-motion';
import { Bot, MessageSquare, Target, Zap, TrendingUp, Brain, Lightbulb, CheckCircle, AlertCircle, Clock, Dumbbell, Apple, Moon, Heart, Trophy, Sparkles, ArrowRight, User, Droplets, Flame } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn } from '@/lib/utils';

const insights = [
  {
    id: '1',
    type: 'nutrition',
    title: 'Protein Target Missed',
    description: "You've hit 85% of your protein goal (153/180g). Add 27g more - a scoop of whey or 100g chicken breast.",
    priority: 'high',
    action: 'Log 27g protein',
    icon: Apple,
    color: 'red',
  },
  {
    id: '2',
    type: 'training',
    title: 'Deload Recommended',
    description: "Your 7-day rolling fatigue index is 87%. Consider a deload week with 50% volume to prevent overtraining.",
    priority: 'high',
    action: 'Schedule deload',
    icon: Dumbbell,
    color: 'orange',
  },
  {
    id: '3',
    type: 'recovery',
    title: 'Sleep Debt Accumulating',
    description: "Average sleep this week: 7.1h (target 8h). You're 6.3h behind. Prioritize 8.5h tonight to start repaying.",
    priority: 'medium',
    action: 'Set bedtime reminder',
    icon: Moon,
    color: 'purple',
  },
  {
    id: '4',
    type: 'lifestyle',
    title: 'Steps Consistency Excellent',
    description: "6/7 days over 10k steps this week. Your NEAT is supporting calorie expenditure well. Keep it up!",
    priority: 'low',
    action: 'View trends',
    icon: Trophy,
    color: 'green',
  },
  {
    id: '5',
    type: 'nutrition',
    title: 'Hydration On Track',
    description: "3.2L today - 80% of 4L target. You're consistent with water intake. Add 800ml more by bedtime.",
    priority: 'low',
    action: 'Log water',
    icon: Droplets,
    color: 'blue',
  },
];

const recommendations = [
  {
    title: "Tomorrow's Workout: Pull Day",
    description: "Based on your 6-day split, tomorrow is Pull Day. Your back is recovered (HRV 58ms). Recommended: Deadlifts 3×5, Pull-ups 3×8, Rows 4×10.",
    type: 'workout',
    icon: Dumbbell,
    color: 'green',
    time: 'Tomorrow 07:00',
  },
  {
    title: 'Pre-Bed Nutrition',
    description: "Casein protein or Greek yogurt (30-40g) 30min before sleep to support overnight muscle protein synthesis.",
    type: 'nutrition',
    icon: Apple,
    color: 'blue',
    time: 'Tonight 22:00',
  },
  {
    title: 'Recovery Protocol',
    description: "With HRV trending down, add 10min foam rolling + breathing exercises tonight. Target: HRV >55ms tomorrow.",
    type: 'recovery',
    icon: Heart,
    color: 'purple',
    time: 'Tonight 21:30',
  },
];

const chatMessages = [
  { role: 'assistant', content: "Hey! I'm your FORGE coach. Based on your data, I have 5 insights and 3 recommendations for you today. What would you like to focus on?", time: '08:00' },
  { role: 'user', content: "Why is my HRV dropping?", time: '08:01' },
  { role: 'assistant', content: "Your HRV dropped from 62ms to 58ms over 3 days. This correlates with: 1) Increased training volume (+15% this week), 2) Sleep debt (6.3h behind), 3) Higher life stress markers. The recovery protocol above addresses this.", time: '08:01' },
  { role: 'user', content: "Should I still do tomorrow's deadlifts?", time: '08:02' },
  { role: 'assistant', content: "Yes, but reduce intensity to RPE 7 instead of 8.5. Your readiness score is 82 - you can train, just manage fatigue. The deload starts after this session.", time: '08:02' },
];

export default function CoachPage() {
  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-text-primary">AI Coach</h1>
          <p className="mt-1 text-text-secondary">Personalized insights, recommendations, and guidance</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="lg"><Sparkles className="w-5 h-5 mr-2" /><span>Analyze My Data</span></Button>
        </div>
      </motion.div>

      {/* Coach Status */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card variant="default" className="bg-gradient-to-br from-accent-purple-bg/30 to-accent-blue-bg/30 border-accent-purple-border/50">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div><p className="text-sm font-medium text-text-secondary">Coach Status</p><p className="mt-1 text-xl font-bold text-text-primary">Active</p></div>
              <div className="w-14 h-14 rounded-xl bg-accent-purple-bg/50 flex items-center justify-center"><Bot className="w-7 h-7 text-accent-purple" /></div>
            </div>
            <div className="mt-4 flex items-center gap-4 text-sm text-text-muted">
              <span className="flex items-center gap-1"><Brain className="w-4 h-4" />5 Insights</span>
              <span className="flex items-center gap-1"><Lightbulb className="w-4 h-4" />3 Recommendations</span>
              <span className="flex items-center gap-1"><MessageSquare className="w-4 h-4" />3 Messages</span>
            </div>
          </CardContent>
        </Card>

        <Card variant="hover"><CardContent className="p-5"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-text-secondary">Readiness</p><p className="mt-1 text-2xl font-bold text-text-primary text-accent-green">82</p></div><div className="w-14 h-14 rounded-xl bg-accent-green-bg flex items-center justify-center"><Zap className="w-7 h-7 text-accent-green" /></div></div><p className="mt-2 text-sm text-text-muted">Ready to train hard</p></CardContent></Card>

        <Card variant="hover"><CardContent className="p-5"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-text-secondary">Recovery</p><p className="mt-1 text-2xl font-bold text-text-primary text-accent-blue">72</p></div><div className="w-14 h-14 rounded-xl bg-accent-blue-bg flex items-center justify-center"><Heart className="w-7 h-7 text-accent-blue" /></div></div><p className="mt-2 text-sm text-text-muted">Good recovery</p></CardContent></Card>

        <Card variant="hover"><CardContent className="p-5"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-text-secondary">Strain</p><p className="mt-1 text-2xl font-bold text-text-primary text-accent-orange">5.8</p></div><div className="w-14 h-14 rounded-xl bg-accent-orange-bg flex items-center justify-center"><Flame className="w-7 h-7 text-accent-orange" /></div></div><p className="mt-2 text-sm text-text-muted">Moderate load</p></CardContent></Card>
      </motion.div>

      {/* Insights */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
        <div className="flex items-center justify-between mb-4"><h2 className="text-xl font-bold text-text-primary">Today's Insights</h2><Badge variant="purple" size="sm">AI Generated</Badge></div>
        <div className="space-y-3">
          {insights.map((insight, index) => (
            <motion.div key={insight.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.2 + index * 0.05 }}>
              <Card variant="hover" className={cn('border-l-4', insight.priority === 'high' && 'border-l-accent-red', insight.priority === 'medium' && 'border-l-accent-orange', insight.priority === 'low' && 'border-l-accent-green')}>
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `var(--color-accent-${insight.color}-bg)` }}><insight.icon className="w-5 h-5" style={{ color: `var(--color-accent-${insight.color})` }} /></div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div><h3 className="font-bold text-text-primary">{insight.title}</h3><p className="mt-1 text-sm text-text-secondary">{insight.description}</p></div>
                        <Badge variant={insight.priority === 'high' ? 'red' : insight.priority === 'medium' ? 'orange' : 'green'} size="sm">{insight.priority}</Badge>
                      </div>
                      <Button variant="secondary" size="sm" className="mt-3">{insight.action}<ArrowRight className="w-3 h-3 ml-1" /></Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Recommendations */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
        <h2 className="text-xl font-bold text-text-primary mb-4">Recommendations</h2>
        <div className="space-y-3">
          {recommendations.map((rec, index) => (
            <motion.div key={rec.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.3 + index * 0.05 }}>
              <Card variant="hover"><CardContent className="p-5"><div className="flex items-start gap-4"><div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `var(--color-accent-${rec.color}-bg)` }}><rec.icon className="w-6 h-6" style={{ color: `var(--color-accent-${rec.color})` }} /></div><div className="flex-1 min-w-0"><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold text-text-primary">{rec.title}</h3><p className="mt-1 text-sm text-text-secondary">{rec.description}</p></div><Badge variant={rec.color as 'green' | 'blue' | 'orange' | 'red' | 'purple' | 'gray'} size="sm">{rec.type}</Badge></div><div className="mt-3 flex items-center gap-3 text-sm text-text-muted"><span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{rec.time}</span><Button variant="ghost" size="sm">Accept</Button><Button variant="ghost" size="sm">Snooze</Button></div></div></div></CardContent></Card>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Chat Interface */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
        <Card variant="default">
          <CardHeader className="pb-3"><h3 className="text-lg font-bold text-text-primary">Chat with Coach</h3></CardHeader>
          <CardContent className="p-0">
            <div className="h-96 flex flex-col">
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {chatMessages.map((msg, index) => (
                  <motion.div key={index} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: index * 0.05 }} className={cn('flex gap-3', msg.role === 'user' && 'flex-row-reverse')}>
                    <div className={cn('w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0', msg.role === 'assistant' ? 'bg-accent-purple-bg' : 'bg-accent-green-bg')}>{msg.role === 'assistant' ? <Bot className="w-4 h-4 text-accent-purple" /> : <User className="w-4 h-4 text-accent-green" />}</div>
                    <div className={cn('max-w-[70%]', msg.role === 'user' ? 'text-right' : '')}><div className={cn('inline-block px-4 py-2 rounded-2xl text-sm', msg.role === 'assistant' ? 'bg-bg-tertiary text-text-primary' : 'bg-accent-green text-bg-primary')}>{msg.content}</div><p className={cn('mt-1 text-xs text-text-muted', msg.role === 'user' ? 'text-right' : '')}>{msg.time}</p></div>
                  </motion.div>
                ))}
              </div>
              <div className="border-t border-border-primary p-4"><div className="flex gap-2"><Input placeholder="Ask your coach anything..." className="flex-1" /><Button variant="secondary" size="sm"><ArrowRight className="w-4 h-4" /></Button></div><p className="mt-2 text-xs text-text-muted text-center">Try: "Adjust my macros for recomp" • "Explain my HRV trend" • "Create a deload week"</p></div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Pending Features */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.4 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card variant="hover" className="border-border-secondary/50"><CardHeader><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><TrendingUp className="w-5 h-5 text-text-muted" /></div><div><h3 className="text-lg font-bold text-text-primary">Program Generator</h3><p className="text-sm text-text-muted">AI-built periodized programs</p></div></div></CardHeader><CardContent className="flex items-center justify-between"><span className="text-text-secondary">Coming in Phase 3</span><Badge variant="gray" size="sm">Pending</Badge></CardContent></Card>
        <Card variant="hover" className="border-border-secondary/50"><CardHeader><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><Target className="w-5 h-5 text-text-muted" /></div><div><h3 className="text-lg font-bold text-text-primary">Form Analysis</h3><p className="text-sm text-text-muted">Video upload + pose estimation</p></div></div></CardHeader><CardContent className="flex items-center justify-between"><span className="text-text-secondary">Coming in Phase 3</span><Badge variant="gray" size="sm">Pending</Badge></CardContent></Card>
        <Card variant="hover" className="border-border-secondary/50"><CardHeader><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><Brain className="w-5 h-5 text-text-muted" /></div><div><h3 className="text-lg font-bold text-text-primary">Adaptive Periodization</h3><p className="text-sm text-text-muted">Auto-adjust based on readiness</p></div></div></CardHeader><CardContent className="flex items-center justify-between"><span className="text-text-secondary">Coming in Phase 3</span><Badge variant="gray" size="sm">Pending</Badge></CardContent></Card>
      </motion.div>
    </div>
  );
}
