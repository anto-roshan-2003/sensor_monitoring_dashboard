import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-sound-gauge',
    standalone: true,
    imports: [CommonModule],
    template: `
    <div class="gauge-container text-center">
      <svg viewBox="0 0 200 110" class="gauge-svg">
        <!-- Defined Gradients or Patterns if needed -->
        <defs>
          <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" flood-opacity="0.3"/>
          </filter>
        </defs>

        <!-- Background Arc (Zones) -->
        <!-- Green Zone (0-55) -> -90 to +9 deg. Total 99 deg span -->
        <path d="M 20 100 A 80 80 0 0 1 92.5 27.5" fill="none" stroke="#28a745" stroke-width="20" />
        
        <!-- Yellow Zone (56-75) -> +9 to +45 deg. Total 36 deg span -->
        <path d="M 94 26.5 A 80 80 0 0 1 156.5 43.5" fill="none" stroke="#ffc107" stroke-width="20" />

        <!-- Red Zone (76-100) -> +45 to +90 deg. Total 45 deg span -->
        <path d="M 158 45 A 80 80 0 0 1 180 100" fill="none" stroke="#dc3545" stroke-width="20" />

        <!-- Tick Marks (Optional, for aesthetics) -->
        <g stroke="#fff" stroke-width="1" opacity="0.5">
           <!-- Example ticks could go here -->
        </g>

        <!-- Needle -->
        <g [style.transform]="'rotate(' + needleRotation + 'deg)'" style="transform-origin: 100px 100px; transition: transform 0.5s ease-out;">
          <circle cx="100" cy="100" r="5" fill="#333" />
          <path d="M 100 100 L 100 25 L 100 100" stroke="#333" stroke-width="4" stroke-linecap="round" />
        </g>
        
        <!-- Base Cover -->
        <circle cx="100" cy="100" r="10" fill="#fff" stroke="#333" stroke-width="2" />
      </svg>

      <div class="gauge-value mt-2">
        <h2 class="display-4 fw-bold mb-0">{{ displayValue }} <small class="text-muted fs-6">dB</small></h2>
        <span class="badge rounded-pill" 
              [ngClass]="{
                'bg-success': status === 'NORMAL',
                'bg-warning text-dark': status === 'WARNING',
                'bg-danger': status === 'ALERT'
              }">
          {{ status }}
        </span>
      </div>
    </div>
  `,
    styles: [`
    .gauge-container {
      max-width: 300px;
      margin: 0 auto;
    }
    .gauge-svg {
      width: 100%;
      height: auto;
      overflow: visible;
    }
  `]
})
export class SoundGaugeComponent implements OnChanges {
    @Input() value: number = 0;

    displayValue: number = 0;
    needleRotation: number = -90;
    status: 'NORMAL' | 'WARNING' | 'ALERT' = 'NORMAL';

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['value']) {
            this.updateGauge();
        }
    }

    private updateGauge() {
        // Clamp value 0-100
        let val = Math.max(0, Math.min(100, this.value));
        this.displayValue = Math.round(val);

        // Map 0-100 to -90 to +90 degrees
        // 0 -> -90
        // 100 -> +90
        // formula: (value / 100) * 180 - 90
        this.needleRotation = (val / 100) * 180 - 90;

        // Determine status
        if (val < 56) {
            this.status = 'NORMAL';
        } else if (val < 76) {
            this.status = 'WARNING';
        } else {
            this.status = 'ALERT';
        }
    }
}
