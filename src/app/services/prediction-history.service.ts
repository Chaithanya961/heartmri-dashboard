import { Injectable } from '@angular/core';
import { PredictionResult } from './dataset-api.service';

export interface PredictionHistoryEntry extends PredictionResult {
  id: string;
  task: 'classifier' | 'autoencoder';
  timestamp: string;
}

@Injectable({
  providedIn: 'root'
})
export class PredictionHistoryService {
  private readonly STORAGE_KEY = 'prediction_history';

  constructor() { }

  savePrediction(result: PredictionHistoryEntry): void {
    const history = this.getPredictionHistory();
    history.push(result);
    if (history.length > 50) {
      history.splice(0, history.length - 50);
    }
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(history));
  }

  getPredictionHistory(): PredictionHistoryEntry[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error loading prediction history:', error);
      return [];
    }
  }

  clearHistory(): void {
    localStorage.removeItem(this.STORAGE_KEY);
  }
}
