import { Component, OnDestroy, OnInit, ViewChildren, QueryList } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { MqttService } from '../../services/mqtt.service';
import { AlertMessage } from '../../models/alert.model';
import { AlertPanelComponent } from '../alert-panel/alert-panel.component';
import { ResetButtonComponent } from '../reset-button/reset-button.component';
import { SoundChartComponent } from '../sound-chart/sound-chart.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AlertPanelComponent,
    ResetButtonComponent,
    SoundChartComponent
  ],
  template: `
    <div class="container-fluid min-vh-100 bg-slate-50 d-flex flex-column" style="font-family: 'Inter', sans-serif;">
      
      <!-- Top Bar with Branding -->
      <nav class="navbar navbar-light bg-white border-bottom shadow-sm mb-4 px-4 py-3">
        <div class="container-fluid d-flex justify-content-between align-items-center">
          <!-- Left: Ecrio Logo -->
          <div class="d-flex align-items-center">
             <img src="assets/images/ecrio.png" alt="Ecrio" height="50">
          </div>

          <!-- Center: Monomer Logo -->
          <!-- <div class="position-absolute start-50 translate-middle-x">
             <img src="assets/images/monomer.png" alt="Monomer" height="70">
          </div> -->

          <!-- Right: Connection Status -->
          <div class="d-flex align-items-center gap-3">
            <span class="badge rounded-pill border" 
                  [ngClass]="isConnected ? 'bg-success-subtle border-success text-success' : 'bg-danger-subtle border-danger text-danger'">
              <i class="bi" [ngClass]="isConnected ? 'bi-wifi' : 'bi-wifi-off'"></i>
              {{ isConnected ? 'Live' : 'Offline' }}
            </span>
          </div>
        </div>
      </nav>

      <!-- Main Content -->
      <div class="container-fluid flex-grow-1 px-4 position-relative">
        
        <!-- Pulse Icon (Sensor Selection Trigger) -->
        <button class="btn btn-primary rounded-circle shadow-lg position-fixed bottom-0 start-0 m-4 d-flex align-items-center justify-content-center border fab-btn"
                style="width: 60px; height: 60px; z-index: 1040;"
                (click)="showSensorModal = true">
          <i class="bi bi-plus fs-4 text-white pulse-animation" style="color: #ffffff;"></i>
        </button>

        <div class="row align-items-stretch h-100 pb-5 g-4 pt-3">
          
          <!-- Empty State -->
          <div *ngIf="selectedSensors.length === 0" class="col-12 text-center mt-5 text-muted">
             <h5>No Sensors Selected</h5>
             <p>Click the plus icon <i class="bi bi-plus"></i> to select sensors.</p>
          </div>

          <!-- Dynamic Grid (Bento UI) -->
          <div *ngFor="let sensor of selectedSensors" [ngClass]="getGridClass()">
            <div class="card border-0 shadow-sm rounded-4 h-100 card-hover-effect bg-white position-relative">
              
              <div class="card-body d-flex flex-column p-4">
                <div class="d-flex align-items-center mb-4">
                  <!-- Reset Button (Left) -->
                  <div class="me-3">
                    <app-reset-button 
                      [disabled]="!isConnected" 
                      (reset)="onResetSensor(sensor.sensor_id)">
                    </app-reset-button>
                  </div>

                  <h6 class="text-uppercase text-muted fw-semibold letter-spacing-2 m-0 flex-grow-1">
                    {{ sensor.sensor_id }} Analysis
                  </h6>
                  <span class="badge bg-light text-dark border">Last 1 Minute</span>
                </div>
                
                <div class="flex-grow-1 position-relative w-100 px-2" style="min-height: 400px;">
                  <app-sound-chart 
                    [sensorId]="sensor.sensor_id"
                    [sensorType]="sensor.sensor_type"
                    [currentValue]="currentValues[sensor.sensor_id] || 0" 
                    [timestamp]="lastUpdates[sensor.sensor_id] || ''">
                  </app-sound-chart>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <footer class="text-center py-4 text-muted mt-auto border-top bg-white">
        <small class="fw-medium">&copy; 2026 Industrial IoT Systems</small>
      </footer>

      <!-- Sensor Selection Panel (Left) -->
      <div *ngIf="showSensorModal" class="sensor-panel position-fixed bottom-0 start-0 m-4 shadow-lg rounded-4 overflow-hidden bg-white border" 
           style="width: 380px; height: 550px; z-index: 1050;">
        <!-- Header -->
        <div class="d-flex justify-content-between align-items-center p-3 bg-light border-bottom">
          <h6 class="m-0 text-dark fw-bold"><i class="bi bi-activity me-2 text-primary"></i>Select Sensors</h6>
          <button class="btn btn-sm btn-icon text-dark hover-danger ms-auto" (click)="showSensorModal = false">
            <i class="bi bi-x-lg fs-5 font-monospace fw-bold"></i>
          </button>
        </div>
        
        <!-- Body -->
        <div class="p-3 h-100 bg-slate-50 d-flex flex-column">
           <div class="list-group flex-grow-1 overflow-auto mb-3">
            <div *ngIf="isLoadingSensors" class="text-center p-3">
              <div class="spinner-border text-primary" role="status"></div>
            </div>
            
            <label *ngFor="let sensor of availableSensors" class="list-group-item d-flex gap-3 border-0 shadow-sm mb-2 rounded-3 align-items-center">
              <input class="form-check-input flex-shrink-0" type="checkbox" 
                     style="width: 1.3em; height: 1.3em;"
                     [checked]="isSensorSelected(sensor.sensor_id)"
                     (change)="toggleSensorSelection(sensor)">
              <div class="d-flex flex-column">
                <strong class="text-dark">{{ sensor.sensor_id }}</strong>
                <small class="text-muted" style="font-size: 0.8rem;">{{ sensor.sensor_type }}</small>
              </div>
            </label>
           </div>

           <button class="btn btn-primary w-100 rounded-pill py-2 fw-semibold shadow-sm mb-4" (click)="applySelection()">
             Apply Selection <i class="bi bi-check-lg ms-1"></i>
           </button>
           <div class="mb-5"></div> <!-- Spacer for footer overlap -->
        </div>
      </div>

      <!-- FAB (Alerts) -->
       <button *ngIf="!showAlerts" 
              class="btn btn-primary rounded-circle shadow-lg position-fixed bottom-0 end-0 m-4 d-flex align-items-center justify-content-center fab-btn" 
              style="width: 60px; height: 60px; z-index: 1040;"
              (click)="toggleAlerts()">
        <i class="bi bi-bell-fill fs-4 text-white"></i>
        <span *ngIf="unreadAlerts > 0" 
              class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger border border-light shadow-sm" style="transform: translate(-80%, -10%) !important;">
          {{ unreadAlerts }}
        </span>
      </button>

      <!-- Alert Chatbox -->
      <div *ngIf="showAlerts" class="alert-chatbox position-fixed bottom-0 end-0 m-4 shadow-lg rounded-4 overflow-hidden bg-white border" 
           style="width: 380px; height: 550px; z-index: 1050;">
        <div class="d-flex justify-content-between align-items-center p-3 bg-light border-bottom">
          <h6 class="m-0 text-dark fw-bold"><i class="bi bi-bell-fill me-2 text-primary"></i>System Alerts</h6>
          <button class="btn btn-sm btn-icon text-dark hover-danger ms-auto" (click)="showAlerts = false">
            <i class="bi bi-x-lg fs-5 font-monospace fw-bold"></i>
          </button>
        </div>
        <div class="h-100 bg-slate-50">
           <app-alert-panel [alerts]="alerts"></app-alert-panel>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .bg-slate-50 { background-color: #f8fafc; }
    .pulse-animation { animation: pulse 2s infinite; }
    @keyframes pulse {
      0% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.1); opacity: 0.8; }
      100% { transform: scale(1); opacity: 1; }
    }
  `]
})
export class DashboardComponent implements OnInit, OnDestroy {
  isConnected: boolean = false;
  alerts: AlertMessage[] = [];

  // Multi-Sensor State
  availableSensors: any[] = [];
  selectedSensors: any[] = [];
  tempSelectedSensors: any[] = [];

  currentValues: { [key: string]: number } = {};
  lastUpdates: { [key: string]: string } = {};

  // UI State
  showAlerts: boolean = false;
  unreadAlerts: number = 0;
  showSensorModal: boolean = false;
  isLoadingSensors: boolean = false;

  private subs: Subscription = new Subscription();

  @ViewChildren(SoundChartComponent) soundCharts!: QueryList<SoundChartComponent>;

  constructor(private mqttService: MqttService) { }

  ngOnInit(): void {
    // 1. Connection Status
    this.subs.add(this.mqttService.isConnected$.subscribe(c => this.isConnected = c));

    // 2. Fetch Sensors
    this.fetchSensors();

    // 3. Sound Data (Multiplexed)
    this.subs.add(
      this.mqttService.soundValue$.subscribe(data => {
        if (data.sensor_id) {
          this.currentValues[data.sensor_id] = data.value;
          this.lastUpdates[data.sensor_id] = data.timestamp;
        }
      })
    );

    // 4. Alerts
    this.subs.add(this.mqttService.alert$.subscribe(alert => this.handleNewAlert(alert)));
  }

  fetchSensors() {
    this.isLoadingSensors = true;
    this.mqttService.getSensors().subscribe({
      next: (sensors) => {
        this.availableSensors = sensors.map(s => {
          if (!s.sensor_type) {
            console.warn(`⚠️ Sensor ${s.sensor_id} missing type. Inferring...`);
            s.sensor_type = this.inferSensorType(s.sensor_id);
          }
          return s;
        });
        const saved = localStorage.getItem('selectedSensors');
        if (saved) {
          const savedSensors = JSON.parse(saved);
          this.selectedSensors = this.availableSensors.filter(s =>
            savedSensors.some((ss: any) => ss.sensor_id === s.sensor_id)
          );
          this.tempSelectedSensors = [...this.selectedSensors];
        }

        console.log('✅ Fetched & Inferred Sensors:', this.availableSensors);
        this.isLoadingSensors = false;
        // Auto-select first 2 if available for demo
        // if (this.availableSensors.length > 0) {
        //   this.selectedSensors = this.availableSensors.slice(0, 2);
        //   this.tempSelectedSensors = [...this.selectedSensors];
        // }
      },
      error: (err) => {
        console.error('Failed to fetch sensors', err);
        this.isLoadingSensors = false;
      }
      
    });
  }

  // Backup inference if backend missing type
  private inferSensorType(sensorId: string): string {
    if (sensorId.startsWith('SOILMSNR')) return 'SOILMSNR';
    if (sensorId.startsWith('DHT11')) return 'DHT11';
    if (sensorId.startsWith('SNDLVSNR')) return 'SNDLVSNR';
    return 'UNKNOWN';
  }

  // Modal Logic
  isSensorSelected(id: string): boolean {
    return this.tempSelectedSensors.some(s => s.sensor_id === id);
  }

  toggleSensorSelection(sensor: any) {
    const index = this.tempSelectedSensors.findIndex(s => s.sensor_id === sensor.sensor_id);
    if (index > -1) {
      this.tempSelectedSensors.splice(index, 1);
    } else {
      this.tempSelectedSensors.push(sensor);
    }
  }

  applySelection() {
    this.selectedSensors = [...this.tempSelectedSensors];
    localStorage.setItem(
      'selectedSensors',
      JSON.stringify(this.selectedSensors)
    );
    this.showSensorModal = false;
  }

  // Dynamic Grid Class
  getGridClass(): string {
    const count = this.selectedSensors.length;
    if (count === 1) return 'col-12';
    if (count === 2) return 'col-lg-6 col-12'; // Split Screen
    return 'col-lg-6 col-12'; // 2x2 Grid (for 3 or 4)
  }

  toggleAlerts() {
    this.showAlerts = !this.showAlerts;
    if (this.showAlerts) this.unreadAlerts = 0;
  }

  onResetSensor(sensorId?: string) {
    this.mqttService.publishReset(); // Global Reset for now, or implement per-sensor reset if backend supports it
    this.alerts = [];
    this.unreadAlerts = 0;
    // localStorage.removeItem('selectedSensors');
    // this.selectedSensors = [];
    // this.tempSelectedSensors = [];

    // Reset specific chart
    if (sensorId) {
      const chart = this.soundCharts.find(c => c.sensorId === sensorId);
      if (chart) chart.reset();
    } else {
      this.soundCharts.forEach(c => c.reset());
    }
  }

  

  private handleNewAlert(alert: AlertMessage) {
    this.alerts.unshift(alert);
    if (!this.showAlerts) this.unreadAlerts++;
    if (this.alerts.length > 50) this.alerts.pop();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }
}
