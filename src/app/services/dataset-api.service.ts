import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

export interface DatasetImage {
  id: string;
  hospital: string;
  name: string;
  url: string;
  description: string;
}

export interface DatasetMetadata {
  total_images: number;
  hospitals: string[];
  hospital_counts: Record<string, number>;
  sample_count: number;
}

export interface DatasetStats {
  total_images: number;
  hospitals: string[];
  hospital_counts: Record<string, number>;
  sample_count: number;
  augmented_images: number;
  augmentation_breakdown: Record<string, number>;
  training_count: number;
  testing_count: number;
  dataset_size_bytes: number;
  dataset_size_mb: number;
}

export interface PredictionResult {
  task: string;
  prediction?: number;
  label?: string;
  reconstruction_error?: number;
  threshold?: number;
  model_path?: string;
  image_id?: string;
  message?: string;
}

export interface PredictionRequest {
  image_path: string;
  task: 'classifier' | 'autoencoder';
  threshold?: number;
}

@Injectable({
  providedIn: 'root'
})
export class DatasetApiService {
  private readonly baseUrl = 'http://127.0.0.1:8000';

  constructor(private http: HttpClient) {}

  getDatasetImages(): Observable<DatasetImage[]> {
    return this.http.get<DatasetImage[]>(`${this.baseUrl}/api/images`).pipe(
      map((images) =>
        images.map((image) => ({
          ...image,
          url: image.url.startsWith('http') ? image.url : `${this.baseUrl}${image.url}`
        }))
      )
    );
  }

  getMetadata(): Observable<DatasetMetadata> {
    return this.http.get<DatasetMetadata>(`${this.baseUrl}/api/metadata`);
  }

  getDatasetStats(): Observable<DatasetStats> {
    return this.http.get<DatasetStats>(`${this.baseUrl}/api/stats`);
  }

  triggerTraining(): Observable<{ status: string; message: string; running?: boolean; started_at?: string; progress?: number; command?: string; results?: any }> {
    return this.http.post<{ status: string; message: string; running?: boolean; started_at?: string; progress?: number; command?: string; results?: any }>(
      `${this.baseUrl}/api/train`,
      {}
    );
  }

  getTrainingStatus(): Observable<{ status: string; message: string; running: boolean; started_at?: string; completed_at?: string; progress?: number; command?: string; results?: any }> {
    return this.http.get<{ status: string; message: string; running: boolean; started_at?: string; completed_at?: string; progress?: number; command?: string; results?: any }>(
      `${this.baseUrl}/api/train-status`
    );
  }

  predictImage(request: PredictionRequest): Observable<PredictionResult> {
    return this.http.post<PredictionResult>(`${this.baseUrl}/api/predict`, request);
  }

  predictImageFile(file: File, task: 'classifier' | 'autoencoder'): Observable<PredictionResult> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('task', task);
    return this.http.post<PredictionResult>(`${this.baseUrl}/api/predict`, formData);
  }
}
