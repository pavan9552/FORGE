# FORGE Recovery Plan

**Plan Created:** 2026-11-29  
**Based on:** FORGE_AUDIT.md findings  
**Execution Strategy:** Incremental, API-first approach

---

## Phase 1: Dashboard Data Integration

### Priority: Critical (P0)

### 1.1 User Stats Cards
**File:** `src/app/(dashboard)/dashboard/page.tsx`

Replace hardcoded state with API fetching:

```typescript
// Fetch user profile
const profileResponse = await fetch('/api/profiles/current');
const profile = await profileResponse.json();

// Fetch workouts count
const workoutsResponse = await fetch('/api/workouts?where[userId]=me');
const workouts = await workoutsResponse.json();
```

**Implementation Steps:**
1. Add `useEffect` hooks to fetch from `/api/profiles/current`
2. Fetch workout count from `/api/workouts` with userId filter
3. Calculate calories burned from workout sessions
4. Fetch heart rate data from analytics endpoint
5. Fetch recent weight from `/api/weight-log`

### 1.2 Recent Workouts List
**Endpoint to use:** `/api/workouts` with `include=sessions,exercises`

### 1.3 Nutrition Metrics
**Endpoints to use:**
- `/api/meals?where[date]=today` for calories/macros
- `/api/foods/search` for food database lookup

### 1.4 Lifestyle Metrics
**Endpoints to use:**
- `/api/steps?startDate=weekStart` for weekly steps
- `/api/water` for water intake
- `/api/sleep` for sleep duration/recovery score

### 1.5 Activity Timeline
**Endpoint to use:** Create new `/api/analytics/activity` or aggregate from multiple sources

---

## Phase 2: Chart Data Integration

### Priority: Critical (P0)

### 2.1 WeeklyChart Component Modification
**File:** `src/components/charts/WeeklyChart.tsx`

**Changes Required:**
1. Make component accept props for data instead of using hardcoded arrays
2. Add data fetching hooks for each chart type
3. Add loading states during data fetch

**New Props Interface:**
```typescript
interface WeeklyChartProps {
  workoutData?: WeeklyDatum[];
  nutritionData?: WeeklyDatum[];
  dailySteps?: DailyDatum[];
  dailySleep?: DailyDatum[];
  dailyWater?: DailyDatum[];
}
```

### 2.2 Data Fetching Hooks
Create in `src/lib/hooks/useChartData.ts`:
```typescript
export function useWeeklyWorkoutData() { ... }
export function useWeeklyNutritionData() { ... }
export function useDailyStepsData() { ... }
export function useDailySleepData() { ... }
export function useDailyWaterData() { ... }
```

### 2.3 Dashboard Integration
Import and use hooks in dashboard page:
```typescript
const { data: workoutData, isLoading } = useWeeklyWorkoutData(profileId);
```

---

## Phase 3: 3D Exercise Viewer Enhancement

### Priority: Major (P1)

### 3.1 Model Loading
**File:** `src/components/exercise/Exercise3DViewer.tsx`

Add GLB model loading:
```typescript
const [model, setModel] = useState<Group | null>(null);
const [progress, setProgress] = useState(0);

useEffect(() => {
  const loader = new GLTFLoader();
  loader.load(`/models/exercises/${exerciseName}.glb`, (gltf) => {
    setModel(gltf.scene);
  }, undefined, (error) => {
    console.error('Failed to load model:', error);
  });
}, [exerciseName]);
```

### 3.2 Muscle Highlighting
Add click/tap interaction:
```typescript
const handleMeshClick = (muscleGroup: string) => {
  // Highlight specific muscle
  // Show exercise form tips
};
```

### 3.3 Camera Controls
Add OrbitControls:
```tsx
<OrbitControls enablePan={false} enableZoom={true} />
```

---

## Phase 4: Photo Comparison Slider

### Priority: Major (P1)

### 4.1 Create Component
**File:** `src/components/photos/PhotoComparisonSlider.tsx`

**Features:**
- Dual image display with draggable divider
- Touch support for mobile
- Before/after labels

**Props:**
```typescript
interface PhotoComparisonSliderProps {
  before: string;  // URL or file path
  after: string;
  label?: string;
  className?: string;
}
```

### 4.2 Integration
Use in dashboard:
```tsx
<PhotoComparisonSlider 
  before={progressPhoto.before}
  after={progressPhoto.after}
  label="Month to Month Progress"
/>
```

---

## Phase 5: Testing & Verification

### 5.1 API Integration Tests
- Test dashboard data loads correctly with sample profile
- Verify charts render with real data
- Check loading states

### 5.2 End-to-End Testing
- Navigate from dashboard to workout tracking
- Verify data persists across page refresh
- Test mobile responsiveness

---

## Implementation Order

| Step | Feature | Effort | Risk |
|------|---------|--------|------|
| 1 | Dashboard user stats | 2h | Low |
| 2 | Dashboard workouts list | 1h | Low |
| 3 | Dashboard nutrition metrics | 1.5h | Medium |
| 4 | Dashboard lifestyle metrics | 1.5h | Medium |
| 5 | Charts data integration | 2h | Medium |
| 6 | 3D viewer model loading | 3h | High |
| 7 | Photo comparison slider | 1.5h | Medium |
| 8 | Testing & bug fixes | 2h | Low |

**Total Estimated Time:** ~14.5 hours

---

## Prerequisites

Before starting implementation, ensure:
1. Profile API returns user ID that can be used for filtering
2. Analytics endpoints exist or create them:
   - `/api/analytics/workouts/weekly`
   - `/api/analytics/nutrition/weekly`
   - `/api/analytics/activity`

---

## Success Criteria

- [x] Dashboard shows real user data (not hardcoded)
- [ ] All 5 charts display actual data from API
- [ ] 3D viewer loads and displays exercise models
- [ ] Photo comparison slider is functional
- [x] No TypeScript errors
- [x] Build passes
- [ ] Mobile responsive

---

## Implementation Complete

### Phase 1: Dashboard Data Integration - ✅ COMPLETED

**Files Modified:**
- `src/app/(dashboard)/dashboard/page.tsx` - Integrated API data fetching
- `src/lib/hooks/useDashboardData.ts` - Created data fetching hooks

**Changes Made:**
1. ✅ Created `useDashboardData` hook to fetch user profile, workouts, and meals
2. ✅ Created `useWeeklyWorkoutData` hook for workout chart data
3. ✅ Created `useWeeklyNutritionData` hook for nutrition chart data  
4. ✅ Created `useDailyStepsData` hook for steps chart data
5. ✅ Created `useDailySleepData` hook for sleep chart data
6. ✅ Created `useDailyWaterData` hook for water chart data
7. ✅ Updated dashboard to use real user data from `/api/profiles/current`
8. ✅ Updated dashboard to fetch workouts from `/api/workouts`
9. ✅ Updated dashboard to calculate nutrition from `/api/meals`
10. ✅ Build passes with no TypeScript errors

### Remaining Tasks

1. **Charts Integration** - Update WeeklyChart components to accept data props and connect to hooks
2. **3D Model Loading** - Add GLB models to Exercise3DViewer
3. **Photo Comparison Slider** - Create slider component
4. **Fix button handlers** - Add onClick for calendar, new workout, etc.

---

## Rollback Plan

If any phase introduces critical issues:
1. Revert to last working commit: `git checkout db65bdf`
2. Re-run `npm run build` to verify
3. Address issues before proceeding