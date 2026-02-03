import { Injectable, OnDestroy, NgZone } from '@angular/core';
import { BehaviorSubject, Subject, Observable } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { HttpClient } from '@angular/common/http';
import { SoundSensorData } from '../models/sound.model';
import { AlertMessage } from '../models/alert.model';
import { AppConfigService } from './app-config.service';

export interface SoundSensorFullData extends SoundSensorData {
    sensor_id?: string;
}

@Injectable({
    providedIn: 'root'
})
export class MqttService implements OnDestroy {

    /* ---------- Streams ---------- */
    private soundValueSubject = new Subject<SoundSensorFullData>();
    public soundValue$ = this.soundValueSubject.asObservable();

    private isConnectedSubject = new BehaviorSubject<boolean>(false);
    public isConnected$ = this.isConnectedSubject.asObservable();

    private alertSubject = new Subject<AlertMessage>();
    public alert$ = this.alertSubject.asObservable();

    /* ---------- Socket ---------- */
    private socket!: Socket;
    private MIDDLEWARE_URL!: string;

    constructor(
        private ngZone: NgZone,
        private http: HttpClient,
        private configService: AppConfigService
    ) {
        this.MIDDLEWARE_URL = this.configService.middlewareUrl;
        console.log('🌐 Middleware URL:', this.MIDDLEWARE_URL);

        this.connect();
    }

    /* ---------- Sensors API ---------- */
    public getSensors(): Observable<any[]> {
        return this.http.get<any[]>(`${this.MIDDLEWARE_URL}/sensors`);
    }

    /* ---------- Socket Connection ---------- */
    private connect() {

        console.log('Connecting to Middleware...');

        this.socket = io(this.MIDDLEWARE_URL, {
            transports: ['websocket', 'polling']
        });

        /* Connection */
        this.socket.on('connect', () => {
            console.log('✅ Connected to Middleware');
        });

        this.socket.on('disconnect', () => {
            console.log('❌ Disconnected');
            this.isConnectedSubject.next(false);
        });

        this.socket.on('connect_error', (err) => {
            console.error('⚠️ Connection error:', err);
            this.isConnectedSubject.next(false);
        });

        /* MQTT status */
        this.socket.on('mqtt_status', (status: { connected: boolean }) => {
            this.ngZone.run(() => {
                this.isConnectedSubject.next(status.connected);
            });
        });

        /* ---------- SENSOR DATA ---------- */

        // Sound sensor (existing)
        this.socket.on('sound_value', (data: any) => {
            this.forwardSensorData(data);
        });

        // Soil moisture
        this.socket.on('moisture_value', (data: any) => {
            this.forwardSensorData(data);
        });

        // Humidity sensor
        this.socket.on('humidity_value', (data: any) => {
            this.forwardSensorData(data);
        });

        /* ---------- Alerts ---------- */
        this.socket.on('alert_message', (data: any) => {
            this.ngZone.run(() => {
                const alert: AlertMessage = {
                    subscriber_id: data.subscriber_id || 'Unknown',
                    msg_type: data.msg_type || 'ALERT',
                    message: data.message,
                    timestamp: new Date().toISOString()
                };

                this.alertSubject.next(alert);
            });
        });
    }

    /* ---------- Forward Sensor Data ---------- */
    private forwardSensorData(data: any) {
        this.ngZone.run(() => {

            const sensorData: SoundSensorFullData = {
                sensor_id: data.sensor_id,
                value: parseFloat(data.value),
                unit: data.unit,
                timestamp: new Date().toISOString()
            };

            this.soundValueSubject.next(sensorData);
        });
    }

    /* ---------- Reset ---------- */
    public publishReset() {
        if (this.socket && this.socket.connected) {
            console.log('📤 RESET sent');
            this.socket.emit('publish_reset');
        }
    }

    /* ---------- Cleanup ---------- */
    ngOnDestroy(): void {
        if (this.socket) {
            this.socket.disconnect();
        }
    }
}
