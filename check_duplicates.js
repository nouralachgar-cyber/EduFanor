const fs = require('fs');
const c = fs.readFileSync('controllers/authController.js', 'utf8');
const lines = c.split('\n');
lines.forEach((line, i) => {
  if (line.includes('const newPassword')) console.log((i+1) + ': ' + line.trim());
});