const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const mqtt = require('mqtt');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// MongoDB Configuration
const MONGO_URI = "mongodb://root:ecr10Qr192@192.168.1.4:30020/DT_ConfigStorage?authSource=admin";
mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ Connected to MongoDB'))
    .catch(err => console.error('❌ MongoDB Connection Error:', err));

// Sensor Schema
const sensorSchema = new mongoose.Schema({
    sensor_id: String,
    sensor_type: String,
    // other fields can be ignored for now
}, { collection: 'sensors' });

const Sensor = mongoose.model('Sensor', sensorSchema);

// API Endpoint: Get Sound Sensors
app.get('/sensors', async (req, res) => {
    try {
        // Filter for SNDLVSNR as requested
        const sensors = await Sensor.find({ sensor_type: { $in: ['SOILMSNR', 'SNDLVSNR', 'DHT11'] } }, 'sensor_id sensor_type');
        res.json(sensors);
    } catch (err) {
        console.error('API Error:', err);
        res.status(500).json({ error: 'Failed to fetch sensors' });
    }
});

// MQTT Configuration
// Connecting to the broker via raw TCP (mqtt://) as requested
const MQTT_BROKER = 'mqtt://192.168.1.4:30000';
const TOPIC_SOUND_VALUE = 'sensors/+';
const TOPIC_ALERT = 'vims/alert/ptt';
const TOPIC_RESET = 'sensor/moisture/reset';

console.log(`Attempting to connect to MQTT Broker at ${MQTT_BROKER}...`);

const mqttClient = mqtt.connect(MQTT_BROKER, {
    clientId: 'nodejs_middleware_' + Math.random().toString(16).substr(2, 8),
    clean: true,
    connectTimeout: 4000,
    reconnectPeriod: 1000,
});

// MQTT Event Handlers
mqttClient.on('connect', () => {
    console.log('✅ Connected to MQTT Broker');

    // Subscribe to topics
    mqttClient.subscribe([TOPIC_SOUND_VALUE, TOPIC_ALERT], (err) => {
        if (err) {
            console.error('❌ Subscription error:', err);
        } else {
            console.log(`📡 Subscribed to: ${TOPIC_SOUND_VALUE}, ${TOPIC_ALERT}`);
        }
    });

    // Notify frontend of connection status
    io.emit('mqtt_status', { connected: true });
});

mqttClient.on('error', (err) => {
    console.error('❌ MQTT Error:', err.message);
    io.emit('mqtt_status', { connected: false });
});

mqttClient.on('offline', () => {
    console.log('⚠️ MQTT Offline');
    io.emit('mqtt_status', { connected: false });
});

mqttClient.on('reconnect', () => {
    console.log('🔄 Reconnecting to MQTT...');
});

// mqttClient.on('message', (topic, message) => {
//     const msgString = message.toString();

//     try {
//         const payload = JSON.parse(msgString);

//         console.log("📩 MQTT:", topic, payload);

//         if (topic.endsWith('/moisture/value') ||
//             topic === 'sensor/moisture/value') {

//             io.emit('moisture_value', payload);
//         }

//         else if (topic.endsWith('/humidity/value') ||
//             topic === 'sensor/humidity/value') {

//             io.emit('humidity_value', payload);
//         }

//         else if (topic === TOPIC_ALERT) {
//             console.log('🚨 Alert received:', payload);
//             io.emit('alert_message', payload);
//         }

//     } catch (e) {
//         console.error('⚠️ Failed to parse message:', e.message);
//     }
// });

mqttClient.on('message', (topic, message) => {
    try {
        const payload = JSON.parse(message.toString());

        if (topic === TOPIC_ALERT) {

            let message;

            // ---- PTT ALERT ----
            if (payload.msg_type === 'ptt') {
                message = payload.subscriber_id;
            }

            // ---- SMS ALERT ----
            else if (payload.msg_type === 'sms') {
                message =
                    payload.message ||
                    payload.msg ||
                    'SMS Alert Received';
            }

            // ---- FALLBACK (future-proof) ----
            else {
                message =
                    payload.message ||
                    payload.msg ||
                    payload.alert_type ||
                    'System Alert';
            }

            const alert = {
                subscriber_id: payload.subscriber_id || 'SYSTEM',
                msg_type: payload.msg_type?.toUpperCase() || 'ALERT',
                message,
                timestamp: payload.timestamp || new Date().toISOString()
            };

            console.log('🚨 Normalized Alert:', alert);
            io.emit('alert_message', alert);
            return;
        }


        // Only process sensor topics: sensors/{sensor_id}
        if (!topic.startsWith('sensors/')) return;

        const { sensor_id, timestamp, sensor_data } = payload;
        if (!sensor_id || !sensor_data) return;

        const value = sensor_data.value;

        console.log('📩 SENSOR:', sensor_id, value);

        // ---- SOIL MOISTURE ----
        if (sensor_id.startsWith('SOILMSNR')) {
            io.emit('moisture_value', {
                sensor_id,
                timestamp,
                value
            });
        }

        // ---- HUMIDITY / DHT ----
        else if (sensor_id.startsWith('DHT11')) {
            io.emit('humidity_value', {
                sensor_id,
                timestamp,
                value
            });
        }

        // ---- SOUND SENSOR (future ready) ----
        else if (sensor_id.startsWith('SNDLVSNR')) {
            io.emit('sound_value', {
                sensor_id,
                timestamp,
                value
            });
        }

    } catch (err) {
        console.error('⚠️ Invalid MQTT payload:', err.message);
    }
});


// Socket.io Event Handlers (Frontend -> Backend -> MQTT)
io.on('connection', (socket) => {
    console.log('👤 Frontend Client Connected:', socket.id);

    // Send current MQTT status immediately on connection
    socket.emit('mqtt_status', { connected: mqttClient.connected });

    // Handle Reset Command from Frontend
    socket.on('publish_reset', () => {
        console.log('🔄 Received RESET command from Frontend');
        if (mqttClient.connected) {
            mqttClient.publish(TOPIC_RESET, JSON.stringify({ command: 'RESET' }), { qos: 1 });
            console.log('📤 Published RESET to MQTT');
        } else {
            console.warn('⚠️ Cannot publish RESET: MQTT not connected');
        }
    });

    socket.on('disconnect', () => {
        console.log('running disconnected:', socket.id);
    });
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`🚀 Middleware running on http://localhost:${PORT}`);
    console.log(`READY to bridge MQTT ↔️ Socket.io`);
});
