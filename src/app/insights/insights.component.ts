import { Component, OnInit } from '@angular/core';
import { DatasetApiService, DatasetStats } from '../services/dataset-api.service';
import { PredictionHistoryService, PredictionHistoryEntry } from '../services/prediction-history.service';

interface TrainingStatus {
  status: string;
  message: string;
  running: boolean;
  started_at?: string;
  completed_at?: string;
  progress?: number;
  command?: string;
  results?: {
    rounds_completed: number;
    final_loss: number;
    task?: 'autoencoder' | 'classifier';
    metrics: Record<string, {
      final_value: number;
      values: number[];
      rounds: number[];
    }>;
  };
}

@Component({
  selector: 'app-insights',
  templateUrl: './insights.component.html',
  styleUrls: ['./insights.component.css']
})
export class InsightsComponent implements OnInit {
  trainingStatus?: TrainingStatus;
  datasetStats?: DatasetStats;
  predictionHistory: PredictionHistoryEntry[] = [];

  constructor(
    private datasetApi: DatasetApiService,
    private predictionHistoryService: PredictionHistoryService
  ) {}

  ngOnInit(): void {
    this.loadTrainingStatus();
    this.loadDatasetStats();
    this.loadPredictionHistory();
  }

  loadTrainingStatus(): void {
    this.datasetApi.getTrainingStatus().subscribe({
      next: (status) => {
        this.trainingStatus = status;
      },
      error: (error) => {
        console.error('Unable to load training status:', error);
      }
    });
  }

  loadDatasetStats(): void {
    this.datasetApi.getDatasetStats().subscribe({
      next: (stats) => {
        this.datasetStats = stats;
      },
      error: (error) => {
        console.error('Unable to load dataset stats:', error);
      }
    });
  }

  loadPredictionHistory(): void {
    this.predictionHistory = this.predictionHistoryService.getPredictionHistory().reverse();
  }

  get trainingProgress(): string {
    return this.trainingStatus?.progress != null ? `${this.trainingStatus.progress}` : 'N/A';
  }

  get trainingRounds(): string {
    return this.trainingStatus?.results?.rounds_completed != null ? `${this.trainingStatus.results.rounds_completed}` : 'N/A';
  }

  get trainingLoss(): string {
    return this.trainingStatus?.results?.final_loss != null ? this.trainingStatus.results.final_loss.toFixed(3) : 'N/A';
  }

  get trainingDuration(): string {
    if (!this.trainingStatus?.started_at || !this.trainingStatus?.completed_at) {
      return 'N/A';
    }
    const start = Date.parse(this.trainingStatus.started_at);
    const end = Date.parse(this.trainingStatus.completed_at);
    const seconds = Math.max(0, Math.floor((end - start) / 1000));
    return `${seconds}s`;
  }

  get activeTask(): string {
    return this.trainingStatus?.results?.task ?? this.trainingStatus?.command?.match(/--task\s+(autoencoder|classifier)/)?.[1] ?? 'Unknown';
  }

  get totalImages(): string {
    return this.datasetStats?.total_images != null ? `${this.datasetStats.total_images}` : 'N/A';
  }

  get augmentedImages(): string {
    return this.datasetStats?.augmented_images != null ? `${this.datasetStats.augmented_images}` : 'N/A';
  }

  get augmentationRatio(): string {
    if (!this.datasetStats || this.datasetStats.total_images === 0) {
      return 'N/A';
    }
    return `${Math.round((this.datasetStats.augmented_images / this.datasetStats.total_images) * 100)}%`;
  }

  get hospitalCount(): string {
    return this.datasetStats?.hospitals.length != null ? `${this.datasetStats.hospitals.length}` : 'N/A';
  }

  get trainingSplit(): string {
    return this.datasetStats?.training_count != null ? `${this.datasetStats.training_count}` : 'N/A';
  }

  get testingSplit(): string {
    return this.datasetStats?.testing_count != null ? `${this.datasetStats.testing_count}` : 'N/A';
  }

  get datasetSize(): string {
    return this.datasetStats ? `${this.datasetStats.dataset_size_mb.toFixed(1)} MB` : 'N/A';
  }

  get predictionCount(): number {
    return this.predictionHistory.length;
  }

  get lastPrediction(): PredictionHistoryEntry | null {
    return this.predictionHistory.length > 0 ? this.predictionHistory[0] : null;
  }

  get lastPredictionTask(): string {
    return this.lastPrediction?.task ?? 'N/A';
  }

  get lastPredictionLabel(): string {
    return this.lastPrediction?.label ?? 'N/A';
  }

  get lastReconstructionError(): string {
    return this.lastPrediction?.reconstruction_error != null ? this.lastPrediction.reconstruction_error.toFixed(3) : 'N/A';
  }

  get lastThreshold(): string {
    return this.lastPrediction?.threshold != null ? this.lastPrediction.threshold.toFixed(3) : 'N/A';
  }

  get lastPredictionValue(): string {
    return this.lastPrediction?.prediction != null ? this.lastPrediction.prediction.toString() : 'N/A';
  }
}
