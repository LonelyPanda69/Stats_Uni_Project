const express = require('express');
var cors = require('cors');
const app = express();
const usersRoute = require('./routes/users.js');

app.use(cors());
app.use(express.json());

app.use("/api/users", usersRoute);
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Server started on port ${PORT}`));