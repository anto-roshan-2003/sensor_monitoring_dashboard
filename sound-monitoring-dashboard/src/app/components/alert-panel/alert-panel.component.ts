import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AlertMessage } from '../../models/alert.model';

@Component({
  selector: 'app-alert-panel',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="h-100 overflow-auto p-3" style="scrollbar-width: thin; scrollbar-color: #dee2e6 transparent;">
      <div *ngIf="alerts.length === 0" class="text-center p-4 text-muted d-flex flex-column h-100 justify-content-center">
        <i class="bi bi-chat-dots fs-1 mb-3 opacity-25"></i>
        <p class="mb-0">No active alerts</p>
      </div>
      
      <div class="d-flex flex-column gap-3">
        <div *ngFor="let alert of alerts" class="alert-bubble p-3 rounded-3 position-relative animate-in border shadow-sm" 
             [ngClass]="alert.msg_type === 'THRESHOLD_BREACH' ? 'bg-danger-subtle border-danger-subtle' : 'bg-white border-light-subtle'">
          
          <div class="d-flex justify-content-between mb-1">
            <span class="badge rounded-pill" 
                  [ngClass]="alert.msg_type === 'THRESHOLD_BREACH' ? 'bg-danger' : 'bg-primary'">
              {{ alert.msg_type }}
            </span>
            <small class="text-muted" style="font-size: 0.75rem;">{{ alert.timestamp | date:'shortTime' }}</small>
          </div>
          
          <p class="mb-0 text-dark mt-2 fw-medium" style="font-size: 0.9rem;">{{ alert.message }}</p>
          <small class="d-block mt-2 text-secondary" style="font-size: 0.75rem;">ID: <span class="font-monospace">{{ alert.subscriber_id }}</span></small>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .alert-bubble {
      transition: all 0.2s;
    }
    .alert-bubble:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 6px rgba(0,0,0,0.05);
    }
    .animate-in {
      animation: fadeIn 0.3s ease-in;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class AlertPanelComponent {
  @Input() alerts: AlertMessage[] = [];
}
