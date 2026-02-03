import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-reset-button',
    standalone: true,
    imports: [CommonModule],
    template: `
    <button class="btn btn-outline-secondary rounded-circle btn-lg p-2 d-flex align-items-center justify-content-center shadow-sm reset-btn" 
            [disabled]="disabled || isResetting" 
            (click)="onReset()"
            title="Reset Sensor">
      <div *ngIf="isResetting" class="spinner-border spinner-border-sm text-primary" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
      <i *ngIf="!isResetting" class="bi bi-arrow-clockwise fs-4"></i>
    </button>
  `,
    styles: [`
    .reset-btn {
      width: 45px;
      height: 45px;
      transition: all 0.2s;
      border-color: #e2e8f0;
      background: white;
      color: #64748b;
    }
    .reset-btn:hover:not(:disabled) {
      background: #f1f5f9;
      color: #0d6efd;
      transform: rotate(90deg);
    }
    .reset-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
  `]
})
export class ResetButtonComponent {
    @Input() disabled: boolean = false;
    @Output() reset = new EventEmitter<void>();

    isResetting: boolean = false;

    onReset() {
        this.isResetting = true;
        this.reset.emit();

        // Simulate visual feedback delay
        setTimeout(() => {
            this.isResetting = false;
        }, 1000);
    }
}
