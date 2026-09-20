import axios from 'axios';
const client = axios.create({
  baseURL: 'http://localhost:5000/api',
});
console.log("With leading slash:", client.getUri({ url: '/auth/register' }));
console.log("Without leading slash:", client.getUri({ url: 'auth/register' }));
