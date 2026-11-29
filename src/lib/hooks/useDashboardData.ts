'use client';

import { useState, useEffect } from 'react';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  weight: number;
  height: number;
  bodyFat: number;
  steps?: number;
  water?: number;
  sleep?: number;
  caloriesBurned?: number;
  heartRate?: number;
  fitnessScore?: number;
}

interface Exercise {
  id: string;
  order: number;
  sets: number;
  reps: number;
  weight: number;
  restTime: number;
  rir: number;
  rpe: number;
  notes: string;
  completed: boolean;
  workoutId: string;
  exerciseId: string;
  exercise: { id: string; name: string; muscleGroup: string; primaryMuscle: string; secondaryMuscles: string[]; equipment: string[]; videoUrl?: string };
}

interface Workout {
  id: string;
  name: string;
  date: string;
  duration: number;
  exercises: Exercise[];
  volume: number;
  completed: boolean;
}

interface NutritionDay {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  caloriesGoal?: number;
  proteinGoal?: number;
  carbsGoal?: number;
  fatGoal?: number;
}

interface Meal {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  timestamp: string;
}

export function useDashboardData() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);

  const todayNutrition = meals.reduce((acc, meal) => ({
    calories: acc.calories + (meal.calories || 0),
    protein: acc.protein + (meal.protein || 0),
    carbs: acc.carbs + (meal.carbs || 0),
    fat: acc.fat + (meal.fat || 0),
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 } as NutritionDay);

  useEffect(() => {
    async function fetchData() {
      try {
        const [profileRes, workoutsRes, mealsRes] = await Promise.all([
          fetch('/api/profiles/current'),
          fetch('/api/workouts?include=sessions&where[completed]=true&take=4'),
          fetch('/api/meals?where[date]=today'),
        ]);

        if (profileRes.ok) {
          const profileData = await profileRes.json();
          setUser(profileData);
        }

        if (workoutsRes.ok) {
          const workoutsData = await workoutsRes.json();
          setWorkouts(workoutsData);
        }

        if (mealsRes.ok) {
          const mealsData = await mealsRes.json();
          setMeals(mealsData);
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  return { user, workouts, todayNutrition, loading };
}

export function useWeeklyWorkoutData() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/analytics/charts?metric=workouts&range=7d');
        if (res.ok) {
          const result = await res.json();
          setData(result.data || []);
        }
      } catch (error) {
        console.error('Error fetching workout chart data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  return { data, loading };
}

export function useWeeklyNutritionData() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/analytics/charts?metric=calories&range=7d');
        if (res.ok) {
          const result = await res.json();
          setData(result.data || []);
        }
      } catch (error) {
        console.error('Error fetching nutrition chart data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  return { data, loading };
}

export function useDailyStepsData() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/analytics/charts?metric=steps&range=7d');
        if (res.ok) {
          const result = await res.json();
          setData(result.data || []);
        }
      } catch (error) {
        console.error('Error fetching steps chart data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  return { data, loading };
}

export function useDailySleepData() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/analytics/charts?metric=sleep&range=7d');
        if (res.ok) {
          const result = await res.json();
          setData(result.data || []);
        }
      } catch (error) {
        console.error('Error fetching sleep chart data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  return { data, loading };
}

export function useDailyWaterData() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/analytics/charts?metric=water&range=7d');
        if (res.ok) {
          const result = await res.json();
          setData(result.data || []);
        }
      } catch (error) {
        console.error('Error fetching water chart data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  return { data, loading };
}