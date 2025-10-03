const express = require('express');
var cors = require('cors');
const app = express();
const squiggleRoute = require('./routes/squiggle');

app.use(cors());
app.use(express.json());

app.use('/api/squiggle', squiggleRoute);
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Server started on port ${PORT}`));