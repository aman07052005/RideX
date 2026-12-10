require('dotenv').config();
const http = require('node:http');
const app = require('./app');
const port = Number(process.env.PORT || 3000);
async function start() {
    const server = http.createServer(app);
    if(process.env.WORKSPACE_ENABLED==='true'&&process.env.DEMO_ONLY!=='true') throw Error('Workspace requires DEMO_ONLY=true');
    if(process.env.WORKSPACE_ENABLED==='true'||process.env.DEMO_ONLY!=='true') await require('./db/db')();
    if(process.env.WORKSPACE_ENABLED==='true'){
        await require('./services/workspace-auth').initialize();
        require('./services/workspace-socket').initialize(server);
    }
    if (process.env.DEMO_ONLY !== 'true') {
        if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required');
        require('./socket').initializeSocket(server);
    }
    server.listen(port, '0.0.0.0', () => console.log(`RideX listening on ${port}`));
}
start().catch(error => { console.error('Startup failed:', error.message); process.exit(1); });
