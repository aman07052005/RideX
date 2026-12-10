require('dotenv').config();
const express = require('express');
const path = require('node:path');
const fs = require('node:fs');
const app = express();
const demoOnly = process.env.DEMO_ONLY === 'true';
app.disable('x-powered-by');
app.use('/api/demo', require('./routes/demo.routes'));
app.use('/api/demo', (req,res)=>res.status(404).json({message:'Demo endpoint not found'}));
if(process.env.WORKSPACE_ENABLED==='true') app.use('/api/workspace',require('./routes/workspace.routes'));
app.use('/api/workspace',(req,res)=>res.status(404).json({message:'Workspace disabled or endpoint not found.'}));
app.get('/health', (req, res) => res.json({ status: 'ok', mode: demoOnly ? 'demo' : 'development' }));
if (!demoOnly) {
    const cors = require('cors');
    const cookieParser = require('cookie-parser');
    app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
    app.use(express.json({ limit: '32kb' }));
    app.use(express.urlencoded({ extended: true, limit: '32kb' }));
    app.use(cookieParser());
    app.use('/users', require('./routes/user.routes'));
    app.use('/captains', require('./routes/captain.routes'));
    app.use('/maps', require('./routes/maps.routes'));
    app.use('/rides', require('./routes/ride.routes'));
} else {
    app.use(['/users','/captains','/maps','/rides','/socket.io'], (req,res) => res.status(404).json({ message:'Live operations are disabled in the public demo' }));
}
const dist = path.resolve(__dirname, '../frontend/dist');
if (fs.existsSync(path.join(dist, 'index.html'))) {
    app.use(express.static(dist));
    app.get('*', (req,res) => res.sendFile(path.join(dist, 'index.html')));
} else {
    app.get('/', (req,res) => res.json({ status:'RideX API', mode:demoOnly?'demo':'development' }));
}
app.use((err,req,res,next) => { console.error(err.message); if(res.headersSent) return next(err); res.status(500).json({message:'Server error'}); });
module.exports = app;
