import { Component, OnInit } from '@angular/core';
import { DatasetApiService, DatasetStats } from '../services/dataset-api.service';
import { DataService, DashboardTile } from '../services/data.service';

interface TrainingStatus {
  status: string;
  message: string;
  running: boolean;
  progress?: number;
  started_at?: string;
  completed_at?: string;
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  tiles: DashboardTile[] = [];
  datasetStats?: DatasetStats;
  trainingStatus?: TrainingStatus;
  isLoadingStats = true;
  isLoadingTrainingStatus = true;

  constructor(
    private dataService: DataService,
    private datasetApi: DatasetApiService
  ) {}

  ngOnInit(): void {
    this.tiles = this.dataService.getDashboardTiles();
    this.loadDatasetStats();
    this.loadTrainingStatus();
  }

  loadDatasetStats(): void {
    this.datasetApi.getDatasetStats().subscribe({
      next: (stats) => {
        this.datasetStats = stats;
        this.isLoadingStats = false;
      },
      error: (err) => {
        console.error('Unable to load dataset stats:', err);
        this.isLoadingStats = false;
      }
    });
  }

  loadTrainingStatus(): void {
    this.datasetApi.getTrainingStatus().subscribe({
      next: (status) => {
        this.trainingStatus = status;
        this.isLoadingTrainingStatus = false;
      },
      error: (err) => {
        console.error('Unable to load training status:', err);
        this.isLoadingTrainingStatus = false;
      }
    });
  }

  get totalImages(): string {
    return this.datasetStats?.total_images != null ? `${this.datasetStats.total_images}` : 'N/A';
  }

  get hospitalCount(): string {
    return this.datasetStats?.hospitals.length != null ? `${this.datasetStats.hospitals.length}` : 'N/A';
  }

  get augmentationCoverage(): string {
    if (!this.datasetStats || this.datasetStats.total_images === 0) {
      return 'N/A';
    }
    return `${Math.round((this.datasetStats.augmented_images / this.datasetStats.total_images) * 100)}%`;
  }

  get pipelineUptime(): string {
    if (this.isLoadingTrainingStatus) {
      return '';
    }
    if (!this.trainingStatus) {
      return 'N/A';
    }
    if (this.trainingStatus.running) {
      return `${this.trainingStatus.progress ?? 0}%`;
    }
    return '100%';
  }
}
