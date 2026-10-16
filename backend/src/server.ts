import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';

import router from './routes/index.js';

const app = express();
const port = process.env.PORT ? process.env.PORT : 8000;

app.use(cookieParser());

app.use(express.json());
app.use('/api/v1', router);

app.listen(port, () => {
    console.log(`Listening on port http://localhost:${port}`);
});