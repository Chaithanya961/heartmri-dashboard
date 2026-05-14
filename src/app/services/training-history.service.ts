import { Injectable } from '@angular/core';

export interface TrainingSession {
  id: string;
  started_at: string;
  completed_at: string;
  command: string;
  results: {
    rounds_completed: number;
    final_loss: number;
    metrics: {
      [key: string]: {
        final_value: number;
        values: number[];
        rounds: number[];
      };
    };
  };
  duration_seconds: number;
}

@Injectable({
  providedIn: 'root'
})
export class TrainingHistoryService {
  private readonly STORAGE_KEY = 'training_history';

  constructor() { }

  saveTrainingSession(session: TrainingSession): void {
    const history = this.getTrainingHistory();
    history.push(session);
    // Keep only last 50 sessions to prevent storage bloat
    if (history.length > 50) {
      history.splice(0, history.length - 50);
    }
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(history));
  }

  getTrainingHistory(): TrainingSession[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error loading training history:', error);
      return [];
    }
  }

  getTrainingSession(id: string): TrainingSession | null {
    const history = this.getTrainingHistory();
    return history.find(session => session.id === id) || null;
  }

  clearHistory(): void {
    localStorage.removeItem(this.STORAGE_KEY);
  }
}
