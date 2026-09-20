import axios from 'axios';
const client = axios.create({
  baseURL: '/api',
});
console.log("URL:", client.getUri({ url: '/auth/register' }));
