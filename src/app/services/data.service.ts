import { Injectable } from '@angular/core';

export interface DashboardTile {
  title: string;
  description: string;
}

@Injectable({
  providedIn: 'root'
})
export class DataService {
  getDashboardTiles(): DashboardTile[] {
    return [
      {
        title: 'MRI Slices',
        description: 'Preview image slices and inspect the current dataset structure.'
      },
      {
        title: 'Segmentation Masks',
        description: 'Compare masks with original slices and track model output quality.'
      },
      {
        title: 'Prediction Metrics',
        description: 'Show model accuracy, dice score, and segmentation performance summaries.'
      },
      {
        title: 'Model Performance',
        description: 'Track HeartMRI-FL model type, working accuracy, and active model status.'
      },
      {
        title: 'Data Summary',
        description: 'Surface dataset counts, hospitals, and training/testing splits.'
      }
    ];
  }
}
