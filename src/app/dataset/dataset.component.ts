import { Component, OnInit } from '@angular/core';
import { DatasetApiService, DatasetImage, DatasetStats } from '../services/dataset-api.service';

interface DatasetMetrics {
  totalSamples: number;
  totalAugmentedSamples: number;
  augmentationTypes: string[];
  hospitals: string[];
  phases: string[];
  frameTypes: string[];
}

interface ImageData {
  name: string;
  path: string;
  type: string;
  description: string;
  url?: string;
}

@Component({
  selector: 'app-dataset',
  templateUrl: './dataset.component.html',
  styleUrls: ['./dataset.component.css']
})
export class DatasetComponent implements OnInit {
  datasetMetrics: DatasetMetrics = {
    totalSamples: 0,
    totalAugmentedSamples: 0,
    augmentationTypes: [],
    hospitals: [],
    phases: ['Training', 'Testing'],
    frameTypes: ['ED (End-Diastolic)', 'ES (End-Systolic)']
  };

  galleryImages: ImageData[] = [];

  fallbackGalleryImages: ImageData[] = [
    { name: 'ED Training Image', path: 'assets/sample_ed.jpg', type: 'Original', description: 'End-diastolic frame from training dataset', url: 'assets/sample_ed.jpg' },
    { name: 'ES Training Image', path: 'assets/sample_es.jpg', type: 'Original', description: 'End-systolic frame from training dataset', url: 'assets/sample_es.jpg' },
    { name: 'ED Segmentation', path: 'assets/sample_mask_ed.jpg', type: 'Mask', description: 'Segmentation mask for ED frame', url: 'assets/sample_mask_ed.jpg' },
    { name: 'ES Segmentation', path: 'assets/sample_mask_es.jpg', type: 'Mask', description: 'Segmentation mask for ES frame', url: 'assets/sample_mask_es.jpg' },
  ];

  isLoadingImages = true;
  datasetStats: DatasetStats | null = null;
  statsError = false;

  augmentationShowcase = [
    { name: 'Original', description: 'Original image from dataset' },
    { name: 'Horizontal Flip', description: 'Mirrored horizontally' },
    { name: 'Vertical Flip', description: 'Mirrored vertically' },
    { name: 'Rotate 15°', description: 'Rotated 15 degrees' },
    { name: 'Rotate 30°', description: 'Rotated 30 degrees' },
    { name: 'Shear 15°', description: 'Sheared 15 degrees' },
  ];

  datasetBreakdown: {
    nonAugmented: number;
    augmented: number;
    training: number;
    testing: number;
    hospitals: Record<string, number>;
  } = {
    nonAugmented: 0,
    augmented: 0,
    training: 0,
    testing: 0,
    hospitals: {}
  };

  selectedAugmentation: string = 'Original';
  selectedPhase: string = 'Training';

  constructor(private datasetApi: DatasetApiService) {}

  ngOnInit(): void {
    // Load dataset information
    this.loadDatasetInfo();
    this.loadDatasetImages();
  }

  loadDatasetImages(): void {
    this.datasetApi.getDatasetImages().subscribe({
      next: (images: DatasetImage[]) => {
        if (images && images.length) {
          this.galleryImages = images.map(image => ({
            name: image.name,
            path: image.id,
            type: image.hospital,
            description: image.description,
            url: image.url
          }));
        }
        this.isLoadingImages = false;
      },
      error: (error) => {
        console.error('Failed to load dataset images:', error);
        this.galleryImages = this.fallbackGalleryImages;
        this.isLoadingImages = false;
      }
    });
  }

  loadDatasetInfo(): void {
    this.datasetApi.getDatasetStats().subscribe({
      next: (stats) => {
        this.datasetStats = stats;
        this.datasetMetrics.hospitals = stats.hospitals;
        this.datasetMetrics.totalSamples = stats.total_images;
        this.datasetMetrics.totalAugmentedSamples = stats.augmented_images;
        this.datasetMetrics.augmentationTypes = Object.entries(stats.augmentation_breakdown)
          .filter(([, count]) => count > 0)
          .map(([name]) => this.humanizeAugmentationKey(name));

        this.datasetBreakdown.nonAugmented = Math.max(stats.total_images - stats.augmented_images, 0);
        this.datasetBreakdown.augmented = stats.augmented_images;
        this.datasetBreakdown.training = stats.training_count;
        this.datasetBreakdown.testing = stats.testing_count;
        this.datasetBreakdown.hospitals = stats.hospital_counts;
      },
      error: (error) => {
        console.error('Failed to load dataset stats:', error);
        this.statsError = true;
      }
    });
  }

  selectAugmentation(augmentation: string): void {
    this.selectedAugmentation = augmentation;
  }

  selectPhase(phase: string): void {
    this.selectedPhase = phase;
  }

  downloadDataset(): void {
    alert('Dataset download initiated. Check your download folder for CardiacMRIDataset.zip');
  }

  getAugmentationPercentage(): number {
    const total = this.datasetBreakdown.augmented + this.datasetBreakdown.nonAugmented;
    return total > 0 ? (this.datasetBreakdown.augmented / total) * 100 : 0;
  }

  humanizeAugmentationKey(key: string): string {
    return key
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (match) => match.toUpperCase())
      .replace('flipped', 'Flipped')
      .replace('rotated', 'Rotated')
      .replace('sheared', 'Sheared');
  }

  getTestingPercentage(): number {
    return ((this.datasetBreakdown.testing / (this.datasetBreakdown.training + this.datasetBreakdown.testing)) * 100);
  }

  getAugmentationPercentageStyle(): string {
    return this.getAugmentationPercentage() + '%';
  }

  getTestingPercentageStyle(): string {
    return this.getTestingPercentage() + '%';
  }

  getNonAugmentationPercentageStyle(): string {
    return (100 - this.getAugmentationPercentage()) + '%';
  }

  getSelectedAugmentationDescription(): string {
    const selected = this.augmentationShowcase.find(a => a.name === this.selectedAugmentation);
    return selected ? selected.description : 'Select an augmentation type to see details.';
  }

  getOriginalSampleImageUrl(): string {
    const originalPatterns = ['original', 'ed', 'es', 'slice'];
    const match = this.galleryImages.find((image) => {
      const target = (image.name || image.path || '').toLowerCase();
      return originalPatterns.some((pattern) => target.includes(pattern));
    });

    return match?.url || this.galleryImages[0]?.url || this.fallbackGalleryImages[0].url;
  }

  getAugmentationSampleImageUrl(): string {
    const patterns: Record<string, string> = {
      'Original': '',
      'Horizontal Flip': '_flipped_horizontal',
      'Vertical Flip': '_flipped_vertical',
      'Rotate 15°': '_rotated_15',
      'Rotate 30°': '_rotated_30',
      'Shear 15°': '_sheared_15',
      'Shear 30°': '_sheared_30'
    };

    const pattern = patterns[this.selectedAugmentation] || '';
    if (pattern) {
      const match = this.galleryImages.find((image) => {
        const target = (image.name || image.path || '').toLowerCase();
        return target.includes(pattern);
      });
      if (match?.url) {
        return match.url;
      }
    }

    return this.getOriginalSampleImageUrl();
  }

  getAugmentationRelatedImages(): ImageData[] {
    if (!this.galleryImages.length) {
      return this.fallbackGalleryImages.slice(0, 4);
    }

    return this.galleryImages.slice(0, 4);
  }

  getHospitalSamples(hospital: string): number {
    return this.datasetBreakdown.hospitals[hospital] || 0;
  }

  getTotalImages(): number {
    return this.datasetStats?.total_images ?? (this.datasetBreakdown.nonAugmented + this.datasetBreakdown.augmented);
  }
}
