import axios from 'axios';
const client = axios.create({
  baseURL: 'http://localhost:5000/api',
});
client.post('/auth/register', { name: "Test User", email: "test2@vitalsync.dev", password: "Password123!", gender: "male", age: 25, heightCm: 180, weightKg: 75, goal: "maintain" })
  .then(res => console.log("Success:", res.status))
  .catch(err => console.error("Error:", err.response ? err.response.status + " " + err.response.statusText + " URL: " + err.request.path : err.message));
