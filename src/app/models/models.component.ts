import { Component, OnDestroy, OnInit } from '@angular/core';
import { DatasetApiService, DatasetImage, PredictionResult } from '../services/dataset-api.service';
import { TrainingHistoryService, TrainingSession } from '../services/training-history.service';

interface ModelDetail {
  label: string;
  value: string;
}

interface ModelInfo {
  type: string;
  name: string;
  version: string;
  status: string;
  accuracy: string;
  diceScore: string;
  precision: string;
  recall: string;
  lastTrained: string;
  description: string;
  details: ModelDetail[];
}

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
    metrics: {
      [key: string]: {
        final_value: number;
        values: number[];
        rounds: number[];
      };
    };
  };
}

@Component({
  selector: 'app-models',
  templateUrl: './models.component.html',
  styleUrls: ['./models.component.css']
})
export class ModelsComponent implements OnInit, OnDestroy {
  models: ModelInfo[] = [];
  trainingInProgress = false;
  trainingMessage = '';
  trainingStatus?: TrainingStatus;
  trainingProgress = 0;
  showTrainingDialog = false;
  statusPollTimer: number | null = null;

  // Prediction state
  datasetImages: DatasetImage[] = [];
  showPredictDialog = false;
  predicting = false;
  predictionMessage = '';
  predictionResult?: PredictionResult;
  selectedPredictTask: 'autoencoder' | 'classifier' = 'autoencoder';
  selectedPredictImageId: string | null = null;
  selectedPredictionModelName = '';
  predictionTab: 'dataset' | 'upload' = 'dataset';
  uploadedFile: File | null = null;
  uploadedFilePreview: string | null = null;
  isDraggingOver = false;

  constructor(private datasetApi: DatasetApiService, private trainingHistory: TrainingHistoryService) {}

  ngOnInit(): void {
    this.models = [
      {
        type: 'Autoencoder',
        name: 'SimpleHeartMRIAutoencoder',
        version: 'v1.0',
        status: 'Active',
        accuracy: '89%',
        diceScore: '0.87',
        precision: '91%',
        recall: '89%',
        lastTrained: '2026-05-10',
        description: 'Anomaly detection autoencoder trained on federated heart MRI scans. Uses reconstruction error to identify abnormal frames and supports DP-enabled training.',
        details: [
          { label: 'Model Type', value: 'Unsupervised Autoencoder' },
          { label: 'Input Channels', value: '1' },
          { label: 'Latent Channels', value: '64' },
          { label: 'Latest Dataset', value: 'CardiacMRIDataset (hospital_0/1/2)' },
          { label: 'Working Accuracy', value: '89% overall' },
          { label: 'Inference Latency', value: '78 ms per slice' }
        ]
      },
      {
        type: 'Classifier',
        name: 'SimpleHeartMRIClassifier',
        version: 'v1.0',
        status: 'Ready',
        accuracy: '85%',
        diceScore: '0.82',
        precision: '88%',
        recall: '86%',
        lastTrained: '2026-05-08',
        description: 'Binary classifier built for downstream validation and quality control. Trained on labelled segmentation data to differentiate normal and anomalous cardiac frames.',
        details: [
          { label: 'Model Type', value: 'Binary Classifier' },
          { label: 'Input Channels', value: '1' },
          { label: 'Output Classes', value: '2' },
          { label: 'Latest Dataset', value: 'CardiacMRIDataset (non-augmented)' },
          { label: 'Working Accuracy', value: '85% overall' },
          { label: 'Inference Latency', value: '42 ms per slice' }
        ]
      }
    ];

    this.refreshTrainingStatus();
  }

  ngOnDestroy(): void {
    if (this.statusPollTimer !== null) {
      clearInterval(this.statusPollTimer);
    }
  }

  refreshTrainingStatus(): void {
    this.datasetApi.getTrainingStatus().subscribe({
      next: (status) => {
        this.handleTrainingStatus(status);
      },
      error: (error) => {
        console.error('Unable to refresh training status:', error);
      }
    });
  }

  handleTrainingStatus(status: TrainingStatus): void {
    this.trainingStatus = status;
    this.trainingInProgress = status.running;
    this.trainingMessage = status.message;

    if (status.running) {
      this.startStatusPolling();
    }
  }

  runTraining(): void {
    this.trainingInProgress = true;
    this.trainingMessage = 'Starting HeartMRI-FL training...';
    this.showTrainingDialog = true;
    this.trainingProgress = 10; // Match backend initial progress

    this.datasetApi.triggerTraining().subscribe({
      next: (response) => {
        this.trainingStatus = {
          status: response.status,
          message: response.message,
          running: response.running ?? false,
          started_at: response.started_at,
          completed_at: undefined,
          progress: response.progress ?? 5,
        };

        this.trainingInProgress = response.running ?? false;
        this.trainingMessage = response.message;
        this.trainingProgress = response.progress ?? 10;

        if (this.trainingStatus.running) {
          this.startStatusPolling();
        }
      },
      error: (error) => {
        console.error('Training request failed:', error);
        this.trainingInProgress = false;
        this.trainingMessage = 'Training request failed. Check the backend.';
      }
    });
  }

  openPredictDialog(task: string): void {
    this.selectedPredictTask = task.toLowerCase() === 'classifier' ? 'classifier' : 'autoencoder';
    this.selectedPredictionModelName = task;
    this.predictionResult = undefined;
    this.predictionMessage = '';
    this.showPredictDialog = true;
    this.predictionMessage = 'Loading available images...';

    if (!this.datasetImages.length) {
      this.datasetApi.getDatasetImages().subscribe({
        next: (images) => {
          this.datasetImages = images;
          if (images.length > 0) {
            this.selectedPredictImageId = images[0].id;
          }
          this.predictionMessage = '';
        },
        error: (error) => {
          console.error('Unable to load dataset images for prediction:', error);
          this.predictionMessage = 'Unable to load images. Please try again later.';
        }
      });
    } else {
      this.predictionMessage = '';
      if (!this.selectedPredictImageId && this.datasetImages.length > 0) {
        this.selectedPredictImageId = this.datasetImages[0].id;
      }
    }
  }

  closePredictDialog(): void {
    this.showPredictDialog = false;
    this.predicting = false;
    this.predictionMessage = '';
    this.predictionResult = undefined;
    this.uploadedFile = null;
    this.uploadedFilePreview = null;
    this.isDraggingOver = false;
  }

  runPrediction(): void {
    if (this.predictionTab === 'dataset') {
      if (!this.selectedPredictImageId) {
        this.predictionMessage = 'Please choose an image to predict.';
        return;
      }
      this.predicting = true;
      this.predictionMessage = 'Sending image to backend for prediction...';
      this.predictionResult = undefined;

      this.datasetApi.predictImage({
        image_path: this.selectedPredictImageId,
        task: this.selectedPredictTask,
      }).subscribe({
        next: (result) => {
          this.predictionResult = result;
          this.predictionMessage = result.message ?? 'Prediction completed successfully.';
          this.predicting = false;
        },
        error: (error) => {
          console.error('Prediction failed:', error);
          this.predictionMessage = 'Prediction failed. Check backend logs or model availability.';
          this.predicting = false;
        }
      });
    } else {
      if (!this.uploadedFile) {
        this.predictionMessage = 'Please upload an image to predict.';
        return;
      }
      this.predicting = true;
      this.predictionMessage = 'Sending image to backend for prediction...';
      this.predictionResult = undefined;

      this.datasetApi.predictImageFile(this.uploadedFile, this.selectedPredictTask).subscribe({
        next: (result) => {
          this.predictionResult = result;
          this.predictionMessage = result.message ?? 'Prediction completed successfully.';
          this.predicting = false;
        },
        error: (error) => {
          console.error('Prediction failed:', error);
          this.predictionMessage = 'Prediction failed. Check backend logs or model availability.';
          this.predicting = false;
        }
      });
    }
  }

  onFileSelected(event: any): void {
    const file: File = event.target.files[0];
    if (file) {
      this.handleFileUpload(file);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver = false;

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.handleFileUpload(files[0]);
    }
  }

  private handleFileUpload(file: File): void {
    const validTypes = ['image/jpeg', 'image/png', 'image/tiff', 'application/octet-stream'];
    if (!validTypes.includes(file.type) && !file.name.match(/\.(dcm|nii|jpg|png|tiff)$/i)) {
      this.predictionMessage = 'Please upload a valid image file (DICOM, NIfTI, JPG, PNG, TIFF)';
      return;
    }

    this.uploadedFile = file;
    const reader = new FileReader();
    reader.onload = (e: any) => {
      this.uploadedFilePreview = e.target.result;
      this.predictionMessage = `File loaded: ${file.name}`;
    };
    reader.readAsDataURL(file);
  }

  getSelectedImageUrl(): string {
    const selected = this.datasetImages.find((image) => image.id === this.selectedPredictImageId);
    return selected?.url ?? '';
  }

  startStatusPolling(): void {
    if (this.statusPollTimer !== null) {
      clearInterval(this.statusPollTimer);
    }

    this.statusPollTimer = window.setInterval(() => {
      this.datasetApi.getTrainingStatus().subscribe({
        next: (status) => {
          this.trainingStatus = status;
          this.trainingInProgress = status.running;
          this.trainingMessage = status.message;
          this.trainingProgress = status.progress ?? this.trainingProgress;

          if (!status.running && this.statusPollTimer !== null) {
            clearInterval(this.statusPollTimer);
            this.statusPollTimer = null;
            this.trainingProgress = 100;
            this.trainingMessage = status.completed_at
              ? `Training completed at ${status.completed_at}`
              : status.message;

            // Save training session to history
            if (status.completed_at && status.results) {
              const session: TrainingSession = {
                id: `training_${Date.now()}`,
                started_at: status.started_at || '',
                completed_at: status.completed_at,
                command: status.command || '',
                results: status.results,
                duration_seconds: status.started_at ?
                  Math.floor((Date.parse(status.completed_at) - Date.parse(status.started_at)) / 1000) : 0
              };
              this.trainingHistory.saveTrainingSession(session);
            }

            // Render charts when training completes
            setTimeout(() => this.renderCharts(), 100);
          }
        },
        error: (error) => {
          console.error('Failed to refresh training status:', error);
          if (this.statusPollTimer !== null) {
            clearInterval(this.statusPollTimer);
            this.statusPollTimer = null;
          }
          this.trainingInProgress = false;
          this.trainingMessage = 'Unable to fetch training status.';
        }
      });
    }, 2000); // Reduced from 4000 to 2000 milliseconds for more responsive updates
  }

  getMetricKeys(): string[] {
    return this.trainingStatus?.results?.metrics ? Object.keys(this.trainingStatus.results.metrics) : [];
  }

  renderCharts(): void {
    if (!this.trainingStatus?.results?.metrics) return;

    // Import Chart.js dynamically
    import('chart.js').then((Chart: any) => {
      Object.keys(this.trainingStatus!.results!.metrics).forEach(metricKey => {
        const canvas = document.getElementById(`chart-${metricKey}`) as HTMLCanvasElement;
        if (!canvas) return;

        const metric = this.trainingStatus!.results!.metrics[metricKey];
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        new Chart(ctx, {
          type: 'line',
          data: {
            labels: metric.rounds.map(r => `Round ${r}`),
            datasets: [{
              label: metricKey,
              data: metric.values,
              borderColor: '#1f77b4',
              backgroundColor: 'rgba(31, 119, 180, 0.1)',
              tension: 0.1
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                display: false
              }
            },
            scales: {
              y: {
                beginAtZero: true
              }
            }
          }
        });
      });
    }).catch(err => {
      console.warn('Chart.js not available for rendering training charts:', err);
    });
  }
}
