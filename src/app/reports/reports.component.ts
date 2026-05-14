import { Component, OnInit } from '@angular/core';
import { TrainingHistoryService, TrainingSession } from '../services/training-history.service';

@Component({
  selector: 'app-reports',
  templateUrl: './reports.component.html',
  styleUrls: ['./reports.component.css']
})
export class ReportsComponent implements OnInit {
  trainingSessions: TrainingSession[] = [];
  selectedSession: TrainingSession | null = null;
  showSessionDetails = false;

  constructor(private trainingHistory: TrainingHistoryService) { }

  ngOnInit(): void {
    this.loadTrainingHistory();
  }

  loadTrainingHistory(): void {
    this.trainingSessions = this.trainingHistory.getTrainingHistory().reverse(); // Most recent first
  }

  selectSession(session: TrainingSession): void {
    this.selectedSession = session;
    this.showSessionDetails = true;
    // Render charts after modal is shown
    setTimeout(() => this.renderSessionCharts(), 100);
  }

  closeSessionDetails(): void {
    this.showSessionDetails = false;
    this.selectedSession = null;
  }

  clearHistory(): void {
    if (confirm('Are you sure you want to clear all training history? This action cannot be undone.')) {
      this.trainingHistory.clearHistory();
      this.trainingSessions = [];
      this.closeSessionDetails();
    }
  }

  formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleString();
  }

  getMetricKeys(session: TrainingSession): string[] {
    return session.results?.metrics ? Object.keys(session.results.metrics) : [];
  }

  renderSessionCharts(): void {
    if (!this.selectedSession?.results?.metrics) return;

    // Import Chart.js dynamically
    import('chart.js').then((Chart: any) => {
      Object.keys(this.selectedSession!.results!.metrics).forEach(metricKey => {
        const canvas = document.getElementById(`report-chart-${this.selectedSession!.id}-${metricKey}`) as HTMLCanvasElement;
        if (!canvas) return;

        const metric = this.selectedSession!.results!.metrics[metricKey];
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
      console.warn('Chart.js not available for rendering session charts:', err);
    });
  }
}
