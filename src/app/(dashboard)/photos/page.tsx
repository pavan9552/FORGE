'use client';

import { motion } from 'framer-motion';
import { Image, Plus, Calendar, Search, Filter, ChevronDown, RotateCcw, Trash2, Download, Eye, Grid, Layout, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn, formatDate } from '@/lib/utils';

const photoTypes = ['All', 'Front', 'Side', 'Back', 'Progress', 'Custom'];

const progressPhotos = [
  { id: '1', type: 'front', date: '2026-11-24', label: 'Week 8 Check-in', notes: 'Down 3.7kg from start. Visible ab definition improving.', tags: ['weekly', 'front'] },
  { id: '2', type: 'side', date: '2026-11-24', label: 'Week 8 Check-in', notes: 'Posture improved. Less anterior pelvic tilt.', tags: ['weekly', 'side'] },
  { id: '3', type: 'back', date: '2026-11-24', label: 'Week 8 Check-in', notes: 'Lat spread developing. Lower back leaner.', tags: ['weekly', 'back'] },
  { id: '4', type: 'front', date: '2026-11-17', label: 'Week 7 Check-in', notes: 'Consistent progress. Waist down 2cm.', tags: ['weekly', 'front'] },
  { id: '5', type: 'side', date: '2026-11-17', label: 'Week 7 Check-in', notes: '', tags: ['weekly', 'side'] },
  { id: '6', type: 'back', date: '2026-11-17', label: 'Week 7 Check-in', notes: '', tags: ['weekly', 'back'] },
  { id: '7', type: 'front', date: '2026-11-10', label: 'Week 6 Check-in', notes: 'First visible upper abs.', tags: ['weekly', 'front'] },
  { id: '8', type: 'side', date: '2026-11-10', label: 'Week 6 Check-in', notes: '', tags: ['weekly', 'side'] },
  { id: '9', type: 'back', date: '2026-11-10', label: 'Week 6 Check-in', notes: '', tags: ['weekly', 'back'] },
  { id: '10', type: 'front', date: '2026-11-03', label: 'Week 5 Check-in', notes: '', tags: ['weekly', 'front'] },
  { id: '11', type: 'side', date: '2026-11-03', label: 'Week 5 Check-in', notes: '', tags: ['weekly', 'side'] },
  { id: '12', type: 'back', date: '2026-11-03', label: 'Week 5 Check-in', notes: '', tags: ['weekly', 'back'] },
];

const typeColors: Record<string, string> = {
  front: 'blue',
  side: 'green',
  back: 'orange',
  progress: 'purple',
  custom: 'red',
};

const typeIcons: Record<string, any> = {
  front: <Layout className="w-5 h-5" />,
  side: <Layout className="w-5 h-5" />,
  back: <Layout className="w-5 h-5" />,
  progress: <TrendingUp className="w-5 h-5" />,
  custom: <Image className="w-5 h-5" />,
};

function PhotoCard({ photo, index }: { photo: typeof progressPhotos[0]; index: number }) {
  const gradientColors = {
    front: 'from-accent-blue-bg/30 to-accent-blue-bg/10',
    side: 'from-accent-green-bg/30 to-accent-green-bg/10',
    back: 'from-accent-orange-bg/30 to-accent-orange-bg/10',
    progress: 'from-accent-purple-bg/30 to-accent-purple-bg/10',
    custom: 'from-accent-red-bg/30 to-accent-red-bg/10',
  };

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3, delay: 0.2 + index * 0.03 }}>
      <Card variant="hover" className="p-0 overflow-hidden group">
        <div className="aspect-square relative bg-gradient-to-br" style={{ background: `var(--color-${gradientColors[photo.type as keyof typeof gradientColors] || 'accent-blue-bg'})` }}>
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
            <div className="w-16 h-16 rounded-xl bg-bg-primary/50 flex items-center justify-center mb-3">{typeIcons[photo.type]}</div>
            <span className="text-xs font-medium text-text-muted uppercase tracking-wider">{photo.type}</span>
          </div>
          <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button variant="ghost" size="sm" className="bg-bg-primary/80 backdrop-blur-sm"><Eye className="w-4 h-4" /></Button>
            <Button variant="ghost" size="sm" className="bg-bg-primary/80 backdrop-blur-sm"><Download className="w-4 h-4" /></Button>
            <Button variant="ghost" size="sm" className="bg-bg-primary/80 backdrop-blur-sm text-accent-red"><Trash2 className="w-4 h-4" /></Button>
          </div>
          <div className="absolute bottom-3 left-3 bg-bg-primary/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-medium text-text-secondary">{formatDate(photo.date)}</div>
        </div>
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-text-primary">{photo.label}</h3>
              {photo.notes && <p className="mt-1 text-sm text-text-secondary">{photo.notes}</p>}
              <div className="mt-2 flex flex-wrap gap-1">{photo.tags.map((tag) => <Badge key={tag} variant="gray" size="xs">{tag}</Badge>)}</div>
            </div>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `var(--color-accent-${typeColors[photo.type]}-bg)` }}>{typeIcons[photo.type]}</div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function ComparisonView() {
  return (
    <Card variant="default">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-purple-bg flex items-center justify-center"><RotateCcw className="w-5 h-5 text-accent-purple" /></div>
            <div><h3 className="text-lg font-bold text-text-primary">Progress Comparison</h3><p className="text-sm text-text-muted">Side-by-side with slider</p></div>
          </div>
          <Badge variant="purple" size="sm">Phase 3</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="aspect-video bg-bg-tertiary rounded-xl flex items-center justify-center border border-border-primary/50 relative overflow-hidden">
          <div className="text-center p-8">
            <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-accent-purple-bg/20 flex items-center justify-center"><RotateCcw className="w-10 h-10 text-accent-purple" /></div>
            <h4 className="text-lg font-semibold text-text-primary mb-2">Comparison Slider</h4>
            <p className="text-text-muted mb-4 max-w-md mx-auto">Select two photos to compare with an interactive slider. Align by pose, date, or measurement.</p>
            <Button variant="ghost" size="sm"><Plus className="w-4 h-4 mr-1" />Enable in Phase 3</Button>
          </div>
          <svg className="absolute inset-0 opacity-10" viewBox="0 0 400 225" preserveAspectRatio="none"><defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeWidth="0.5" /></pattern></defs><rect width="100%" height="100%" fill="url(#grid)" /></svg>
        </div>
      </CardContent>
    </Card>
  );
}

export default function PhotosPage() {
  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h1 className="text-3xl md:text-4xl font-bold text-text-primary">Progress Photos</h1><p className="mt-1 text-text-secondary">Visual tracking of your transformation</p></div>
        <div className="flex items-center gap-3"><Button variant="ghost" size="lg"><Grid className="w-5 h-5" /></Button><Button variant="ghost" size="lg"><Layout className="w-5 h-5" /></Button><Button variant="secondary" size="lg"><Plus className="w-5 h-5" /><span>Add Photo</span></Button></div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4">
        {photoTypes.map((type) => <Button key={type} variant="ghost" size="sm" className="whitespace-nowrap">{type}</Button>)}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Photos', value: '12', icon: Image, color: 'blue' },
          { label: 'Weeks Tracked', value: '8', icon: Calendar, color: 'green' },
          { label: 'Front/Side/Back', value: '4/4/4', icon: Layout, color: 'orange' },
          { label: 'Latest', value: 'Nov 24', icon: Image, color: 'purple' },
        ].map((stat, index) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 + index * 0.05 }}>
            <Card variant="hover"><CardContent className="p-5"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-text-secondary">{stat.label}</p><p className="mt-1 text-2xl font-bold text-text-primary">{stat.value}</p></div><div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `var(--color-accent-${stat.color}-bg)` }}><stat.icon className="w-6 h-6" style={{ color: `var(--color-accent-${stat.color})` }} /></div></div></CardContent></Card>
          </motion.div>
        ))}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}><ComparisonView /></motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
        <div className="flex items-center justify-between mb-4"><h2 className="text-xl font-bold text-text-primary">Photo History</h2><div className="flex items-center gap-2"><Button variant="ghost" size="sm"><Grid className="w-4 h-4" /></Button><Button variant="ghost" size="sm"><Layout className="w-4 h-4" /></Button></div></div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">{progressPhotos.map((photo, index) => <PhotoCard key={photo.id} photo={photo} index={index} />)}</div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.4 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card variant="hover" className="border-border-secondary/50"><CardHeader><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><RotateCcw className="w-5 h-5 text-text-muted" /></div><div><h3 className="text-lg font-bold text-text-primary">Comparison Slider</h3><p className="text-sm text-text-muted">Interactive before/after overlay</p></div></div></CardHeader><CardContent className="flex items-center justify-between"><span className="text-text-secondary">Coming in Phase 3</span><Badge variant="gray" size="sm">Pending</Badge></CardContent></Card>
        <Card variant="hover" className="border-border-secondary/50"><CardHeader><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><TrendingUp className="w-5 h-5 text-text-muted" /></div><div><h3 className="text-lg font-bold text-text-primary">Timeline Animation</h3><p className="text-sm text-text-muted">Auto-generated progress video</p></div></div></CardHeader><CardContent className="flex items-center justify-between"><span className="text-text-secondary">Coming in Phase 3</span><Badge variant="gray" size="sm">Pending</Badge></CardContent></Card>
        <Card variant="hover" className="border-border-secondary/50"><CardHeader><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><Image className="w-5 h-5 text-text-muted" /></div><div><h3 className="text-lg font-bold text-text-primary">Photo Analysis</h3><p className="text-sm text-text-muted">AI body composition estimation</p></div></div></CardHeader><CardContent className="flex items-center justify-between"><span className="text-text-secondary">Coming in Phase 3</span><Badge variant="gray" size="sm">Pending</Badge></CardContent></Card>
      </motion.div>
    </div>
  );
}
