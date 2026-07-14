const express = require('express');
const https = require('https');
const WebSocket = require('ws');
const path = require('path');
const fs = require('fs');

const app = express();

const sslOptions = {
    key: fs.readFileSync(path.join(__dirname, 'key.pem')),
    cert: fs.readFileSync(path.join(__dirname, 'cert.pem'))
};

const server = https.createServer(sslOptions, app);
const wss = new WebSocket.Server({ server });

app.use(express.static(path.join(__dirname, 'public')));

class VideoProcessor {
    constructor() {
        this.isRecording = false;
        this.frameCount = 0;
        this.currentSessionDir = '';
        this.sessionId = '';
        this.arData = []; // Data from ARCore
        this.autoSave = true;
        console.log("[Processor] AR module initialized.");
    }

    startSession() {
        if (this.isRecording) return;
        
        const now = new Date();
        this.sessionId = now.toISOString().replace(/[:.]/g, '-').slice(0, -5);
        this.currentSessionDir = path.join(__dirname, 'dataset', `session_${this.sessionId}`);
        
        if (!fs.existsSync(this.currentSessionDir)) {
            fs.mkdirSync(this.currentSessionDir, { recursive: true });
        }
        
        this.isRecording = true;
        this.frameCount = 0;
        this.arData = [];
        console.log(`[Processor] ✅ Session started: ${this.sessionId}`);
        return this.sessionId;
    }

    processFrame(frameBuffer) {
        if (!this.isRecording) return;
        
        this.frameCount++;
        const fileName = `${String(this.frameCount).padStart(6, '0')}.jpg`;
        const filePath = path.join(this.currentSessionDir, fileName);
        fs.writeFileSync(filePath, frameBuffer);
        
        if (this.frameCount % 50 === 0) {
            console.log(`[Processor] Session ${this.sessionId}: saved ${this.frameCount} frames.`);
        }
    }

    processARData(arData) {
        if (!this.isRecording) return;
        
        this.arData.push({
            frame: arData.frame,
            timestamp: arData.timestamp,
            position: arData.position,  // X, Y, Z in meters from ARCore
            angles: arData.angles       // alpha, beta, gamma
        });
    }

    saveSession() {
        if (!this.isRecording) return 0;
        this.isRecording = false;
        
        // Save ARCore data (position in meters + angles)
        const arFilePath = path.join(this.currentSessionDir, 'ar_data.json');
        fs.writeFileSync(arFilePath, JSON.stringify(this.arData, null, 2));
        
        // Save metadata
        const meta = {
            sessionId: this.sessionId,
            totalFrames: this.frameCount,
            totalARRecords: this.arData.length,
            timestamp: new Date().toISOString()
        };
        fs.writeFileSync(path.join(this.currentSessionDir, 'meta.json'), JSON.stringify(meta, null, 2));
        
        console.log(`[Processor] ✅ Session ${this.sessionId} SAVED. Frames: ${this.frameCount}, AR records: ${this.arData.length}`);
        return this.frameCount;
    }

    deleteSession() {
        if (!this.isRecording) return;
        this.isRecording = false;
        
        if (fs.existsSync(this.currentSessionDir)) {
            fs.rmSync(this.currentSessionDir, { recursive: true, force: true });
            console.log(`[Processor] ❌ Session ${this.sessionId} DELETED.`);
        }
    }

    autoSaveOnDisconnect() {
        if (this.isRecording && this.autoSave) {
            console.log(`[Processor] ⚠️ Connection lost! Auto-saving session ${this.sessionId}...`);
            this.saveSession();
        }
    }
}

const processor = new VideoProcessor();

if (!fs.existsSync('dataset')) fs.mkdirSync('dataset');

wss.on('connection', (ws) => {
    console.log('[Server] ✅ Mobile device connected!');
    
    ws.on('message', (message, isBinary) => {
        // Check message type
        if (isBinary || Buffer.isBuffer(message)) {
            // Try to parse as JSON (sometimes text comes as Buffer)
            let messageStr = message.toString('utf8');
            try {
                const cmd = JSON.parse(messageStr);
                if (cmd.action === 'start') {
                    console.log('[Server] Received command: start');
                    const sessionId = processor.startSession();
                    ws.send(JSON.stringify({ status: 'session_started', sessionId }));
                } 
                else if (cmd.action === 'save') {
                    console.log('[Server] Received command: save');
                    const count = processor.saveSession();
                    ws.send(JSON.stringify({ status: 'session_saved', frameCount: count }));
                }
                else if (cmd.action === 'delete') {
                    console.log('[Server] Received command: delete');
                    processor.deleteSession();
                    ws.send(JSON.stringify({ status: 'session_deleted' }));
                }
                else if (cmd.type === 'ar_data') {
                    processor.processARData(cmd.data);
                }
            } catch (e) {
                // This is binary data (JPEG frame)
                processor.processFrame(message);
            }
        } else {
            // Text message
            try {
                const cmd = JSON.parse(message);
                if (cmd.action === 'start') {
                    const sessionId = processor.startSession();
                    ws.send(JSON.stringify({ status: 'session_started', sessionId }));
                } 
                else if (cmd.action === 'save') {
                    const count = processor.saveSession();
                    ws.send(JSON.stringify({ status: 'session_saved', frameCount: count }));
                }
                else if (cmd.action === 'delete') {
                    processor.deleteSession();
                    ws.send(JSON.stringify({ status: 'session_deleted' }));
                }
                else if (cmd.type === 'ar_data') {
                    processor.processARData(cmd.data);
                }
            } catch (e) {
                console.error('[Server] JSON parsing error:', e);
            }
        }
    });
    
    ws.on('close', () => {
        console.log('[Server] Connection closed.');
        processor.autoSaveOnDisconnect();
    });
});

const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`\n========================================`);
    console.log(`EdgeVO AR Server started!`);
    console.log(`(https://<YOUR_IP>:${PORT})`);
    console.log(`========================================\n`);
});