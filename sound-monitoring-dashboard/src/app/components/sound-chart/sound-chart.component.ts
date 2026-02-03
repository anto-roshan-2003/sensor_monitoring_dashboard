import {
  Component,
  Input,
  ViewChild,
  OnInit,
  OnChanges,
  SimpleChanges,
  AfterViewInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChartData, ChartOptions } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';

@Component({
  selector: 'app-sound-chart',
  standalone: true,
  imports: [CommonModule, BaseChartDirective],
  template: `
    <div class="h-100 w-100">
      <canvas
        baseChart
        [type]="'line'"
        [data]="lineChartData"
        [options]="lineChartOptions">
      </canvas>
    </div>
  `
})
export class SoundChartComponent
  implements OnInit, OnChanges, AfterViewInit {

  /* ---------- Inputs ---------- */
  @Input() sensorId: string = '';
  @Input() sensorType: string = '';
  @Input() currentValue: number = 0;
  @Input() timestamp: string = '';

  @ViewChild(BaseChartDirective) chart?: BaseChartDirective;

  private readonly MAX_POINTS = 60;
  private chartReady = false;

  /* ---------- Chart Data ---------- */
  public lineChartData: ChartData<'line'> = {
    labels: [],
    datasets: [
      {
        data: [],
        label: 'Sensor Value',
        fill: true,
        tension: 0.35,
        borderWidth: 2,
        backgroundColor: 'rgba(13,110,253,0.12)',
        borderColor: '#0d6efd',
        pointRadius: 2,
        pointHoverRadius: 4
      }
    ]
  };

  /* ---------- Chart Options ---------- */
  public lineChartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    scales: {
      x: {
        grid: { display: false },
        ticks: {
          maxTicksLimit: 6,
          color: '#6c757d'
        },
        title: {
          display: true,
          text: 'Time'
        }
      },
      y: {
        min: 0,
        max: 100,
        grid: {
          color: 'rgba(0,0,0,0.06)'
        },
        ticks: {
          color: '#6c757d'
        },
        title: {
          display: true,
          text: 'Value'
        }
      }
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#212529',
        callbacks: {
          label: (ctx) => {
            const unit =
              this.sensorType === 'DHT11' ? '%' :
              this.sensorType === 'SNDLVSNR' ? 'dB' : '';
            return `${ctx.parsed.y} ${unit}`;
          }
        }
      }
    }
  };

  /* ---------- Lifecycle ---------- */

  ngOnInit(): void {}

  ngAfterViewInit(): void {
    // Ensure chart is fully mounted
    setTimeout(() => {
      this.chartReady = true;
      this.updateAxisLabel();
      this.chart?.update();
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['sensorType']) {
      this.updateAxisLabel();
    }

    if (
      this.chartReady &&
      changes['timestamp'] &&
      this.timestamp &&
      !isNaN(this.currentValue)
    ) {
      this.pushData(this.currentValue, this.timestamp);
    }
  }

  /* ---------- Core Logic ---------- */

  private pushData(value: number, timestamp: string): void {
    if (!this.chart) return;

    const data = this.lineChartData.datasets[0].data as number[];
    const labels = this.lineChartData.labels as string[];

    const timeLabel = new Date(timestamp).toLocaleTimeString('en-GB', {
      hour12: false
    });

    data.push(value);
    labels.push(timeLabel);

    if (data.length > this.MAX_POINTS) {
      data.shift();
      labels.shift();
    }

    this.chart.update('none');
  }

  private updateAxisLabel(): void {
    let yLabel = 'Value';
    let datasetLabel = 'Sensor Value';
    let max = 100;

    if (this.sensorType === 'SOILMSNR') {
      yLabel = 'Wet Level';
      datasetLabel = 'Soil Moisture';
      max = 100;
    }
    else if (this.sensorType === 'DHT11') {
      yLabel = 'Humidity (%)';
      datasetLabel = 'Humidity';
      max = 100;
    }
    else if (this.sensorType === 'SNDLVSNR') {
      yLabel = 'Sound Level (dB)';
      datasetLabel = 'Sound Level';
      max = 120;
    }

    this.lineChartData.datasets[0].label = datasetLabel;

    if (this.lineChartOptions.scales?.['y']) {
      this.lineChartOptions.scales['y'] = {
        ...this.lineChartOptions.scales['y'],
        max,
        title: {
          display: true,
          text: yLabel
        }
      };
    }

    this.chart?.update();
  }

  /* ---------- Public API ---------- */

  public reset(): void {
    this.lineChartData.datasets[0].data = [];
    this.lineChartData.labels = [];
    this.chart?.update();
  }
}
